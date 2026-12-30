import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { adresOku, adresYaz } from "../../lib/adres.ts";
import { BLOKTA_HARF, desenDesteklenir, KALIPLAR, koltukRengi } from "../../lib/desen.ts";
import { ATLAS, ekKoltuklar, etiketYuzleri, koltukEtiketleri, tribunEtiketleri } from "../../lib/ayrinti.ts";
import { CATI_YAZILARI, catiAgi, catiYaziYuzleri, YAZI_GOZU } from "../../lib/cati.ts";
import { grupYeri } from "../../lib/loca.ts";
import { ac, paketle, SAPMA } from "../../lib/paket.ts";
import { genelKamera, GENEL_FOV, HEDEF } from "../../lib/kamera.ts";
import { blokAdedi, enYakinKoltuk, girisOrani, koltukKonumu, koltukVar, sahaYonu, sinirla, siraBul } from "../../lib/koltuk.ts";
import { blokYuzeyleri, catiDilimleri, catiKotu, etkinPanolar, kapiAraligi, ledKarosu, ledSeridi, ustYapiAgi } from "../../lib/yapi.ts";
import { halka, KALE_GIRIS, KAPI, kapiArmasi, KESIT, TRIBUN, uzaklik } from "../../lib/halka.ts";
import type { LedVerisi, Nokta, StadyumVerisi } from "../../lib/tipler.ts";

const oku = (y: string) => JSON.parse(readFileSync(new URL(y, import.meta.url), "utf8"));
const veri: StadyumVerisi = oku("../../data/bloklar.2026-27.json");
const led: LedVerisi = oku("../../data/led.json");
const bul = (id: string) => veri.bloklar.find((b) => b.id === id);

test("koltuk → konum → koltuk tüm koltuklarda aynı sonucu verir", () => {
  for (const b of veri.bloklar) for (const s of b.siralar) {
    for (let k = s.ilkKoltuk; k < s.ilkKoltuk + s.adet; k++) {
      const r = enYakinKoltuk(b, koltukKonumu(s, k));
      if (r.sira !== s.no || r.koltuk !== k) assert.fail(`${b.id} ${s.no}/${k} → ${r.sira}/${r.koltuk}`);
    }
  }
});

test("üst üste binen koltuk yok, aralık en az 45 cm", () => {
  for (const b of veri.bloklar) for (const s of b.siralar) {
    for (let k = s.ilkKoltuk + 1; k < s.ilkKoltuk + s.adet; k++) {
      const u = uzaklik(koltukKonumu(s, k - 1), koltukKonumu(s, k));
      if (u < 0.45) assert.fail(`${b.id} ${s.no}/${k}: ${u}`);
    }
  }
});

test("blok ve sıra kimlikleri tekrarlanmaz, bilinen toplamlar tutar", () => {
  assert.equal(new Set(veri.bloklar.map((b) => b.id)).size, veri.bloklar.length);
  for (const b of veri.bloklar) {
    assert.equal(new Set(b.siralar.map((s) => s.no)).size, b.siralar.length, b.id);
    if (b.beklenenAdet) assert.equal(blokAdedi(b), b.beklenenAdet, b.id);
  }
  assert.equal(blokAdedi(bul("maraton-alt-e")!), 704);
});

test("koltuk sayısı TFF kapasitesini aşmaz ve ondan %3'ten fazla eksik kalmaz", () => {
  // Seçilemeyen Fenerium orta kat koltukları da sayılır; yerdeki yedek kulübesi sayılmaz.
  const ek = ekKoltuklar().filter((k) => k.p[1] > 5).length;
  const toplam = veri.bloklar.reduce((t, b) => t + blokAdedi(b), ek);
  assert.ok(toplam <= 47430, String(toplam));
  assert.ok(toplam > 47430 * 0.97, String(toplam));
});

test("numaralandırma kaynaklarla aynı: harfler, blok sayısı ve loca numaraları", () => {
  const harfler = (t: string, k: string) => veri.bloklar.filter((b) => b.tribun === t && b.kat === k).map((b) => b.harf).join("");
  for (const t of ["maraton", "fenerium"]) for (const k of ["alt", "ust"]) assert.equal(harfler(t, k), "ABCDEFGHI");
  for (const t of ["kuzey", "guney"]) {
    assert.equal(harfler(t, "alt"), "IJKLMNOP");
    assert.equal(harfler(t, "ust"), "ABCDEFGH");
  }
  // Loca 1 kuzeyden (+x) 1'le, Loca 2 güneyden (-x) 101'le başlar; 1907 A bloğu güneydedir.
  for (const [id, no, x, yon] of [["maraton-loca-1", "1", 0, 1], ["maraton-loca-1", "34", 33, -1], ["maraton-loca-2", "101", 29, -1], ["maraton-loca-2", "130", 0, 1], ["fenerium-1907", "A", 0, -1], ["fenerium-1907", "N", 13, 1]] as const) {
    const b = bul(id)!;
    const koltuk = x * grupYeri(b, { blok: id, sira: 1, koltuk: 1 })!.grup.koltuk + 1;
    const y = grupYeri(b, { blok: id, sira: 1, koltuk })!;
    assert.deepEqual([y.no, y.koltuk], [no, 1]);
    assert.ok(koltukKonumu(b.siralar[0], koltuk)[0] * yon > 55, `${id} ${no}`);
  }
});

test("koltuk 1 sahadan bakınca soldadır ve sıra sahaya bakar", () => {
  for (const b of veri.bloklar) for (const s of b.siralar) {
    const [nx, nz] = sahaYonu(s);
    assert.ok(nx * s.bas[0] + nz * s.bas[2] < 0, b.id);
    // Sahadan tribüne bakış yönü -n; sağı n'in saat yönündeki dikmesidir.
    assert.ok((s.son[0] - s.bas[0]) * nz - (s.son[2] - s.bas[2]) * nx > 0, b.id);
  }
});

test("yazı bloklara sığar ve desteklenen harflerden oluşur", () => {
  for (const d of veri.desenler) {
    if (d.kaliplar) assert.equal(d.kaliplar.length, d.bloklar.length);
    else {
      assert.ok(desenDesteklenir(d.metin));
      assert.equal([...d.metin].length, d.bloklar.length * BLOKTA_HARF);
    }
    // Harfler merdivene değmez: bloğun ilk ve son koltuğu hep zemin rengindedir.
    for (const b of d.bloklar.map((id) => bul(id)!)) for (const s of b.siralar) {
      for (const k of [s.ilkKoltuk, s.ilkKoltuk + s.adet - 1]) assert.equal(koltukRengi(b, d, s, k), b.renk);
    }
    const sari = d.bloklar.map((id) => {
      const b = bul(id)!;
      return b.siralar.reduce((t, s) => t + Array.from({ length: s.adet }, (_, i) => koltukRengi(b, d, s, s.ilkKoltuk + i)).filter((r) => r === d.renk).length, 0);
    });
    if (!d.kaliplar) assert.ok(sari.reduce((a, b) => a + b) > 300, d.id);
    // Kalıp eksiksiz boyanır: ne merdivende ne de ilk ya da son sırada kesilir.
    else assert.deepEqual(sari, d.kaliplar.map((k) => [...KALIPLAR[k].join("")].filter((c) => c === "1").length), d.id);
  }
});

test("LED: her parça sahadan düz okunur, halka boşluksuz kapanır, tekrar tam sayıdır", () => {
  for (const s of led.seritler) {
    const g = ledSeridi(s);
    const n = s.yol.length + (s.kapali ? 1 : 0);
    for (let i = 1; i < n; i++) {
      const [ax, , az] = g.konum.slice((i - 1) * 6, (i - 1) * 6 + 3);
      const [bx, , bz] = g.konum.slice(i * 6, i * 6 + 3);
      // Merkezden bakınca u'nun arttığı yön sağ olmalı: (b - a) × dışarı > 0.
      assert.ok((ax * bz - az * bx) > 0, `${s.id} ${i}. parça ters`);
    }
    if (s.kapali) {
      assert.deepEqual(g.konum.slice(0, 3), g.konum.slice(-6, -3));
    }
    const tekrar = g.uv[g.uv.length - 2];
    assert.ok(Math.abs(tekrar - Math.round(tekrar)) < 1e-6);
    assert.ok(Math.abs(g.uzunluk / Math.round(tekrar) - ledKarosu(s)) / ledKarosu(s) < 0.05);
  }
});

test("adres → seçim → adres aynı kalır, hatalı adres mesaj verir", () => {
  const a = "/stadyum/maraton-alt-e?sira=12&koltuk=7";
  const r = adresOku("/stadyum/maraton-alt-e", "?sira=12&koltuk=7", bul);
  assert.equal(adresYaz(r.secim, r.mod), a);
  assert.equal(r.hata, null);
  assert.match(adresOku("/stadyum/yok", "", bul).hata!, /blok/);
  for (const q of ["?sira=99&koltuk=1", "?sira=abc&koltuk=1", "?koltuk=3"]) {
    assert.match(adresOku("/stadyum/maraton-alt-e", q, bul).hata!, /sıra yok/);
  }
  for (const q of ["?sira=1&koltuk=99", "?sira=1&koltuk=1.5", "?sira=1"]) {
    const h = adresOku("/stadyum/maraton-alt-e", q, bul);
    assert.match(h.hata!, /koltuk yok/);
    assert.ok(koltukVar(siraBul(bul("maraton-alt-e")!, h.secim!.sira)!, h.secim!.koltuk));
  }
});

test("sıra değişince koltuk sınırlar içinde kalır", () => {
  const b = bul("kuzey-ust-a")!;
  const s = sinirla(b, 0, 500);
  assert.equal(s.sira, 1);
  assert.equal(s.koltuk, b.siralar[0].adet);
});

test("tıklama yüzeyleri bloğun bütün koltuklarını örter", () => {
  // Üstten bakışta koltuk noktası dörtgenlerden birinin içinde olmalı.
  const icinde = (p: Nokta, d: Nokta[]) => {
    const yon = d.map((a, i) => { const b = d[(i + 1) % 4]; return (b[0] - a[0]) * (p[2] - a[2]) - (b[2] - a[2]) * (p[0] - a[0]); });
    return yon.every((v) => v >= -0.01) || yon.every((v) => v <= 0.01);
  };
  for (const b of veri.bloklar) {
    const y = blokYuzeyleri(b);
    const disarida = b.siralar.flatMap((s) => [s.ilkKoltuk, s.ilkKoltuk + s.adet - 1].filter((k) => !y.some((d) => icinde(koltukKonumu(s, k), d))));
    // Köşe bloklarında sıra uçları hafif kavislidir; en fazla birkaç uç koltuk taşabilir.
    assert.ok(disarida.length <= 4, `${b.id}: ${disarida.length}`);
  }
});

test("alt köşede açıklık var: ilk 10 sıra köşeye en az 7 m kala biter", () => {
  for (const [id, x] of [["kuzey-alt-j", "bas"], ["kuzey-alt-o", "son"], ["guney-alt-j", "bas"], ["guney-alt-o", "son"]] as const) {
    const b = bul(id)!;
    const [on, arka] = [siraBul(b, 10)!, siraBul(b, 11)!];
    assert.ok(Math.abs(arka[x][2]) - Math.abs(on[x][2]) > 7, id);
  }
});

test("genel kamera her ekran oranında stadyumun tamamını gösterir", () => {
  const noktalar = [...halka(KESIT.cephe.d, 0), ...halka(KESIT.cati.sacakD, KESIT.cati.sacakY)];
  for (const oran of [375 / 812, 375 / 600, 768 / 1024, 1, 1440 / 900, 21 / 9]) {
    const k = genelKamera(oran);
    const f = [0, 1, 2].map((i) => HEDEF[i] - k[i]);
    const boy = Math.hypot(...f);
    const [fx, fy, fz] = f.map((v) => v / boy);
    const yb = Math.hypot(fx, fz);
    const sag = [-fz / yb, 0, fx / yb];
    const yuk = [sag[1] * fz - sag[2] * fy, sag[2] * fx - sag[0] * fz, sag[0] * fy - sag[1] * fx];
    const ty = Math.tan((GENEL_FOV * Math.PI) / 360);
    for (const p of noktalar) {
      const g = p.map((v, i) => v - k[i]);
      const nokta = (v: number[]) => v[0] * g[0] + v[1] * g[1] + v[2] * g[2];
      const z = nokta([fx, fy, fz]);
      assert.ok(z > 0);
      assert.ok(Math.abs(nokta(sag) / z) <= ty * oran, `oran ${oran} yatay`);
      assert.ok(Math.abs(nokta(yuk) / z) <= ty, `oran ${oran} dikey`);
    }
  }
});

test("panolar düz okunur, çatının altında kalır, görselsiz pano çizilmez", () => {
  assert.ok(led.panolar.length > 0);
  assert.equal(new Set(led.panolar.map((p) => p.id)).size, led.panolar.length);
  for (const p of led.panolar) {
    assert.ok(p.sol[0] * p.sag[2] - p.sol[2] * p.sag[0] > 0, `${p.id} ters`);
    // Panonun halkadaki uzaklığı; çatı içeri doğru yükselir.
    const d = Math.max(Math.abs(p.sol[0]) - TRIBUN.onX, Math.abs(p.sol[2]) - TRIBUN.onZ);
    assert.ok(p.sol[1] + p.yukseklik < catiKotu(d) - 0.9, `${p.id} çatıya giriyor`);
    if (p.gorsel) assert.ok(readFileSync(new URL(`../../public${p.gorsel}`, import.meta.url)).length < 80 * 1024, p.gorsel);
  }
  assert.equal(etkinPanolar([{ ...led.panolar[0], gorsel: null }, { ...led.panolar[1], aktif: false }]).length, 0);
});

test("etiketler: her metin atlasta var, her merdivende her sıra numaralı, yazılar düz okunur", () => {
  const e = tribunEtiketleri(veri.bloklar);
  assert.equal(e.filter((x) => /[A-Z]/.test(x.metin)).length, veri.bloklar.filter((b) => b.harf).length);
  // Aralarında yalnızca merdiven kalan her komşu sıra çiftinde iki numara.
  let cift = 0;
  for (const kat of ["alt", "ust"]) {
    const l = veri.bloklar.filter((b) => b.kat === kat);
    l.forEach((b, i) => { for (const s of b.siralar) { const k = siraBul(l[(i + 1) % l.length], s.no); if (k && uzaklik(s.son, k.bas) < 3) cift++; } });
  }
  assert.ok(cift > 1200);
  assert.equal(e.filter((x) => /\d/.test(x.metin)).length, 2 * cift);
  const hepsi = [...e, ...veri.bloklar.flatMap(koltukEtiketleri)];
  for (const x of hepsi) if (!ATLAS.includes(x.metin)) assert.fail(`atlasta yok: ${x.metin}`);
  // sağ × yukarı, okuyana doğru bakar: basamak alnı sahaya, koltuk arkası dışarıya.
  const yuz = (x: (typeof hepsi)[0]) => [x.sag[1] * x.yukari[2] - x.sag[2] * x.yukari[1], x.sag[2] * x.yukari[0] - x.sag[0] * x.yukari[2], x.sag[0] * x.yukari[1] - x.sag[1] * x.yukari[0]];
  assert.ok(yuz(e[0])[0] * e[0].merkez[0] + yuz(e[0])[2] * e[0].merkez[2] < 0);
  assert.ok(yuz(e[1])[1] > 0.99);
  const k = koltukEtiketleri(veri.bloklar[0])[0];
  assert.ok(yuz(k)[0] * k.merkez[0] + yuz(k)[2] * k.merkez[2] > 0);
  assert.equal(etiketYuzleri(e).sira.length, e.length * 6);
});

test("çatı yazısı: her harfe bir dilim düşer, iki yazı da aynı yönden düz okunur", () => {
  for (const y of CATI_YAZILARI) {
    assert.ok([...y.metin].length <= YAZI_GOZU[0]);
    assert.ok([...y.metin].length <= catiDilimleri().filter((d) => d.kenar === y.kenar).length);
  }
  // Tavandaki gölge aynı harfleri taşır ve üstteki yazının altında kalır.
  const [ust, alt] = [catiYaziYuzleri(), catiYaziYuzleri(true)];
  const y = (k: number[]) => k.filter((_, i) => i % 3 === 1);
  assert.equal(ust.uv.length, alt.uv.length * 40);
  assert.ok(Math.max(...y(alt.konum)) < Math.max(...y(ust.konum)));
  const { konum, uv } = catiYaziYuzleri();
  // Fenerium tarafından (-z) bakınca sağ -x, yukarı +z'dir; u ve v de o yönlerde artmalı.
  for (let i = 0; i < konum.length / 9; i += 2) {
    const [a, b, c] = [0, 1, 2].map((k) => ({ x: konum[i * 9 + k * 3], z: konum[i * 9 + k * 3 + 2], u: uv[i * 6 + k * 2], v: uv[i * 6 + k * 2 + 1] }));
    assert.ok((b.u - a.u) * (a.x - b.x) > 0);
    assert.ok((c.v - b.v) * (c.z - b.z) > 0);
  }
});

test("çatı membranının yüzleri yukarı bakar ve tüm koltukları örter", () => {
  const { konum: k, normal } = catiAgi();
  for (let i = 0; i < k.length; i += 9) {
    const ny = (k[i + 5] - k[i + 2]) * (k[i + 6] - k[i]) - (k[i + 3] - k[i]) * (k[i + 8] - k[i + 2]);
    if (ny * normal[i + 1] < 0) assert.fail(`ters yüz ${i / 9}`);
  }
  assert.ok(KESIT.cati.onD <= KESIT.alt.d);
});

test("koltuklar köşede devam eder: altta kesintisiz, üstte yalnızca kule aralığı boş", () => {
  for (const [kat, no, bosluk] of [["alt", 20, 0], ["ust", 20, 4]] as const) {
    const l = veri.bloklar.filter((b) => b.kat === kat);
    const kopuk = l.filter((b, i) => uzaklik(siraBul(b, no)!.son, siraBul(l[(i + 1) % l.length], no)!.bas) > 3);
    assert.equal(kopuk.length, bosluk, kat);
  }
});

test("paketlenen veri kaynağın aynısıdır ve günceldir", () => {
  const diskte = oku("../../data/paket.json");
  assert.deepEqual(diskte, JSON.parse(JSON.stringify(paketle(veri))), "npm run paketle çalıştır");
  const acik = ac(diskte);
  veri.bloklar.forEach((b, i) => b.siralar.forEach((s, j) => {
    const t = acik.bloklar[i].siralar[j];
    assert.deepEqual([t.no, t.adet, t.ilkKoltuk, t.bosluklar], [s.no, s.adet, s.ilkKoltuk, s.bosluklar], b.id);
    assert.ok(uzaklik(s.bas, t.bas) < 3 * SAPMA && uzaklik(s.son, t.son) < 3 * SAPMA, b.id);
  }));
});

test("her sırada koltuklar 1'den başlar ve atlamadan gider", () => {
  for (const b of veri.bloklar) for (const s of b.siralar) assert.equal(s.ilkKoltuk, 1, `${b.id} sıra ${s.no}`);
});

test("kapı iki adidas logosunun arasında, kale arkası üst katında her düz bloğun ortasında bir giriş var", () => {
  const girisli = (id: string) => bul(id)!.siralar.filter((s) => girisOrani(s)).map((s) => s.no);
  assert.deepEqual(girisli(KAPI.blok), Array.from({ length: KAPI.son }, (_, i) => i + 1));
  const [x0, x1] = kapiAraligi(veri.bloklar);
  const logo = veri.desenler.find((d) => d.id === "adidas")!.bloklar.map((id) => bul(id)!.siralar[0]);
  assert.ok(x0 < logo[0].son[0] && x1 > logo[1].bas[0] && x0 - x1 > 2.5);
  assert.ok(Math.abs(kapiArmasi()[0] - (x0 + x1) / 2) < 0.03);
  const olan = veri.bloklar.filter((b) => b.siralar.some((s) => girisOrani(s))).map((b) => b.id);
  assert.deepEqual(olan, ["maraton-alt-e", ..."bcdefg".split("").map((h) => `guney-ust-${h}`), ..."bcdefg".split("").map((h) => `kuzey-ust-${h}`)]);
  for (const id of olan.slice(1)) assert.equal(girisli(id).length, KALE_GIRIS.son, id);
});

test("kuzey ve güneyde iki kat arasında açık boşluk var, LED üst katın alnında durur", () => {
  const { loca, loca2, kaleUst } = KESIT;
  assert.ok(kaleUst.alinAlt - loca2.y > 2);
  for (const p of led.seritler.find((s) => s.id === "loca")!.yol.slice(2, 6)) {
    assert.ok(p[1] === loca.led && Math.abs(p[0]) - TRIBUN.onX < kaleUst.d);
  }
  // Boşluğun ortasında, alt katın arkasından koridorun dibine kadar kale arkasını kapatan duvar yok.
  const { konum: k } = ustYapiAgi();
  const y = (loca2.y + kaleUst.alinAlt) / 2;
  for (let i = 0; i < k.length; i += 9) {
    const [xs, ys, zs] = [0, 1, 2].map((e) => [k[i + e], k[i + 3 + e], k[i + 6 + e]]);
    const d = xs.map((v) => Math.abs(v) - TRIBUN.onX);
    const genis = Math.max(...zs) - Math.min(...zs) > 10 && zs.every((z) => Math.abs(z) <= TRIBUN.kisa + 0.1);
    if (genis && Math.min(...ys) < y && Math.max(...ys) > y) assert.ok(Math.min(...d) >= kaleUst.boslukD - 0.1 || Math.max(...d) < 0, `${d}`);
  }
});
