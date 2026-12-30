import { aciklikKenari, ara, GIRIS, katKesiti, KESIT, SAHA, TRIBUN, tribunHatti, uzaklik } from "./halka.ts";
import { grupYeri, GRUP } from "./loca.ts";
import { girisOrani, koltukKonumu, sahaYonu, siraBul } from "./koltuk.ts";
import type { Blok, Nokta } from "./tipler.ts";
import { type Ag, bitisikSiralar, Cizici, kapiAraligi, onHatlar, onKenar, R, yukselt } from "./yapi.ts";

/** Stadyumun ince ayrıntıları: parmaklık, korkuluk, kulübeler, tünel, kaleler, etiketler. */

const siraliKat = (bloklar: Blok[], kat: Blok["kat"]) => bloklar.filter((b) => b.kat === kat);

/** Komşu iki blok arasındaki merdivenin bir sıradaki sol ve sağ kenarı; tribün girişinde yoktur. */
function merdiven(blok: Blok, komsu: Blok, no: number): [Nokta, Nokta] | null {
  const cift = bitisikSiralar(blok, komsu, no);
  if (!cift) return null;
  const m: [Nokta, Nokta] = [onKenar(cift[0])[1], onKenar(cift[1])[0]];
  return uzaklik(m[0], m[1]) < 3 ? m : null;
}

/** Ön parmaklık ve merdiven korkulukları. */
export function tribunAyrintiAgi(bloklar: Blok[]): Ag {
  const c = new Cizici();
  const y0 = KESIT.alt.y;

  // Ön parmaklık. Üst kotu, ilk sıradaki gözden taç çizgisine giden hattın altında kalır.
  const parmaklik = (p: Nokta, q: Nokta, y: number, boy: number, renk: typeof R.beyaz) => {
    for (const h of [0.12, boy]) c.cubuk(yukselt(p, y + h), yukselt(q, y + h), 0.07, renk);
    const adet = Math.round(uzaklik(p, q) / 0.28);
    for (let k = 0; k < adet; k++) {
      const [a, b] = [ara(p, q, k / adet), ara(p, q, k / adet + (k % 9 ? 0.03 : 0.09) / uzaklik(p, q))];
      c.dortgen(yukselt(a, y), yukselt(b, y), yukselt(b, y + boy), yukselt(a, y + boy), renk);
    }
  };
  // Uzun tribünlerde merdivenler eşit aralıklı değildir: Alt E geniştir, Maraton kapısında parmaklık kesilir.
  const merdivenX = (tribun: Blok["tribun"]) => {
    const l = bloklar.filter((b) => b.tribun === tribun && b.kat === "alt");
    return l.slice(1).map((b, i) => (l[i].siralar[0].son[0] + b.siralar[0].bas[0]) / 2);
  };
  for (const [p, q] of onHatlar(KESIT.alt.d - 0.75, kapiAraligi(bloklar))) {
    // Her merdivenin önünde 2 m'lik sarı çift kapı; aralarda beyaz parmaklık ve eğik destekler.
    const boy = uzaklik(p, q);
    const esit = Math.round(boy / 15.9);
    const duraklar = p[2] === q[2]
      ? [0, ...merdivenX(p[2] > 0 ? "maraton" : "fenerium").map((x) => (x - p[0]) / (q[0] - p[0])).filter((t) => t > 0 && t < 1), 1]
      : Array.from({ length: esit + 1 }, (_, i) => i / esit);
    const n = duraklar.length - 1;
    // Kale arkasında parmaklığın arasından yükselen, ucu sahaya eğik direkler.
    if (p[2] !== q[2]) for (let k = 0; k < 24; k++) {
      const [o, yon] = [ara(p, q, (k + 0.35) / 24), -Math.sign(p[0])];
      c.cubuk(yukselt(o, y0), yukselt(o, y0 + 1.75), 0.07, R.beyaz);
      c.cubuk(yukselt(o, y0 + 1.75), [o[0] + yon * 0.35, y0 + 2.1, o[2]], 0.05, R.beyaz);
    }
    for (let i = 0; i < n; i++) {
      const [a, b, m] = [ara(p, q, duraklar[i]), ara(p, q, duraklar[i + 1]), ara(p, q, duraklar[i + 1] - (i < n - 1 ? 2 / boy : 0))];
      parmaklik(a, m, y0, 0.82, R.beyaz);
      if (i < n - 1) parmaklik(m, b, y0, 0.82, R.sari);
      for (let k = 1; k < 6; k++) {
        const o = ara(a, m, k / 6);
        const ic: Nokta = Math.abs(p[0] - q[0]) > 1 ? [o[0], y0, o[2] + Math.sign(o[2]) * 0.32] : [o[0] + Math.sign(o[0]) * 0.32, y0, o[2]];
        c.cubuk(yukselt(o, y0 + 0.7), ic, 0.05, R.beyaz);
      }
    }
  }
  // Köşe açıklıklarının önünde, zemin kotunda sarı servis kapıları.
  const x = TRIBUN.onX - 0.75;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    parmaklik([sx * x, 0, sz * aciklikKenari()], [sx * x, 0, sz * (TRIBUN.onZ - 0.75)], 0, 1.15, R.sari);
  }

  // Merdiven ortasında, aralarında geçiş bırakan kısa korkuluklar.
  for (const kat of ["alt", "ust"] as const) {
    const sirali = siraliKat(bloklar, kat);
    sirali.forEach((blok, bi) => {
      const komsu = sirali[(bi + 1) % sirali.length];
      const orta = (no: number, h: number): Nokta | null => {
        const m = merdiven(blok, komsu, no);
        if (!m) return null;
        const o = ara(m[0], m[1], 0.5);
        return yukselt(o, o[1] + h);
      };
      for (let i = 2; i + 3 <= KESIT[kat].sira; i += 5) {
        const [a, b, a0, b0] = [orta(i, 0.92), orta(i + 3, 0.92), orta(i, 0), orta(i + 3, 0)];
        if (!a || !b || !a0 || !b0) continue;
        const renk = blok.tribun === "kuzey" && (kat === "alt" ? blok.harf >= "N" : blok.harf >= "F") ? R.sari : R.korkuluk;
        c.cubuk(a, b, 0.04, renk);
        c.cubuk(a0, a, 0.04, renk);
        c.cubuk(b0, b, 0.04, renk);
      }
    });
  }

  return c.bitir();
}

/** Kulübe ve tünelin ölçüleri. Fenerium önünde, orta çizginin iki yanında. */
export const KULUBE = { x: [-14, 14], boy: 13, onZ: -44.5, arkaZ: -46.1, onY: 1.72, arkaY: 2, koltuk: 14 };

/** Yedek kulübeleri, oyuncu tüneli ve hakem masası. */
export function sahaAyrintiAgi(): Ag {
  const c = new Cizici();
  const kutu = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, r: typeof R.beyaz) => {
    const n = (x: number, y: number, z: number): Nokta => [x, y, z];
    c.dortgen(n(x0, y0, z1), n(x1, y0, z1), n(x1, y1, z1), n(x0, y1, z1), r);
    c.dortgen(n(x0, y0, z0), n(x1, y0, z0), n(x1, y1, z0), n(x0, y1, z0), r);
    c.dortgen(n(x0, y0, z0), n(x0, y0, z1), n(x0, y1, z1), n(x0, y1, z0), r);
    c.dortgen(n(x1, y0, z0), n(x1, y0, z1), n(x1, y1, z1), n(x1, y1, z0), r);
    c.dortgen(n(x0, y1, z0), n(x1, y1, z0), n(x1, y1, z1), n(x0, y1, z1), r);
  };

  const { boy, onZ, arkaZ, onY, arkaY } = KULUBE;
  // Taç çizgisi ile Fenerium arasında suni çim.
  c.dortgen([-57.5, 0.015, -39.4], [57.5, 0.015, -39.4], [57.5, 0.015, -46.6], [-57.5, 0.015, -46.6], R.suniCim);
  for (const x of KULUBE.x) {
    const [x0, x1] = [x - boy / 2, x + boy / 2];
    kutu(x0, x1, 0, 0.16, arkaZ, onZ + 0.3, R.zemin);
    c.dortgen([x0, 0, arkaZ], [x1, 0, arkaZ], [x1, arkaY, arkaZ], [x0, arkaY, arkaZ], R.kulube);
    // Öne doğru kıvrılan üst kapak.
    const kavis: [number, number][] = [[arkaZ, arkaY], [arkaZ + 0.7, arkaY + 0.02], [onZ - 0.3, onY + 0.13], [onZ, onY]];
    for (let i = 1; i < kavis.length; i++) {
      const [[z0, y0], [z1, y1]] = [kavis[i - 1], kavis[i]];
      c.dortgen([x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1], R.kulubeUst);
    }
    c.cubuk([x0, onY, onZ], [x1, onY, onZ], 0.1, R.sari);
    for (const u of [x0, x1]) {
      c.dortgen([u, 0, arkaZ], [u, 0, onZ - 0.45], [u, onY + 0.1, onZ - 0.3], [u, arkaY, arkaZ], R.kulubeUst);
    }
    for (let k = 1; k < 4; k++) c.cubuk([x0 + (boy * k) / 4, onY, onZ], [x0 + (boy * k) / 4, arkaY, arkaZ], 0.06, R.celik);
  }

  // Oyuncu tüneli: tribün duvarından çıkan lacivert kemer.
  const [w, dis, ic, z0, z1] = [1.9, 2.2, 1.85, -47.75, -46.4];
  const kemer = (k: number, r: number, tepe: number): [number, number] => {
    const a = (Math.PI * k) / 10;
    return [-Math.cos(a) * (r / 1), Math.sin(a) ** 0.6 * tepe];
  };
  for (let k = 0; k < 10; k++) {
    const [[a, ya], [b, yb]] = [kemer(k, w, dis), kemer(k + 1, w, dis)];
    const [[e, ye], [f, yf]] = [kemer(k, w - 0.3, ic), kemer(k + 1, w - 0.3, ic)];
    c.dortgen([a, ya, z0], [b, yb, z0], [b, yb, z1], [a, ya, z1], R.tunel);
    c.dortgen([a, ya, z1], [b, yb, z1], [f, yf, z1], [e, ye, z1], k % 2 ? R.sari : R.beyaz);
    c.dortgen([e, 0, z1 - 0.1], [f, 0, z1 - 0.1], [f, yf, z1 - 0.1], [e, ye, z1 - 0.1], R.karanlik);
  }
  // Tünelden sahaya giden lacivert halı.
  c.dortgen([-1.5, 0.07, z1], [1.5, 0.07, z1], [1.5, 0.07, -SAHA.en / 2 - 1], [-1.5, 0.07, -SAHA.en / 2 - 1], R.tunel);

  // Dördüncü hakem masası.
  kutu(4.6, 6.2, 0.7, 0.76, -43.2, -42.6, R.beyaz);
  for (const x of [4.7, 6.1]) c.cubuk([x, 0, -42.9], [x, 0.7, -42.9], 0.06, R.celik);

  return c.bitir();
}

/** Kale direkleri ve köşe bayrakları. Oyunun parçasıdır; görünürlük denetimine girmez. */
export function kaleAgi(): Ag {
  const c = new Cizici();
  // Köşe bayrakları: 1,5 m direk.
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const [x, z] = [(sx * SAHA.boy) / 2, (sz * SAHA.en) / 2];
    c.cubuk([x, 0, z], [x, 1.5, z], 0.05, R.beyaz);
    c.dortgen([x, 1.12, z], [x - sx * 0.45, 1.2, z], [x - sx * 0.45, 1.42, z], [x, 1.5, z], R.sari);
  }

  // Kaleler (7,32 × 2,44 m): direkler ve ağı geren arka çerçeve.
  for (const yon of [-1, 1]) {
    const x = (yon * SAHA.boy) / 2;
    c.cubuk([x, 2.44, -3.72], [x, 2.44, 3.72], 0.12, R.beyaz);
    for (const z of [-3.66, 3.66]) {
      c.cubuk([x, 0, z], [x, 2.44, z], 0.12, R.beyaz);
      c.cubuk([x + yon * 2, 0, z], [x + yon * 2, 2.3, z], 0.06, R.celikKoyu);
    }
    c.cubuk([x + yon * 2, 0.06, -3.66], [x + yon * 2, 0.06, 3.66], 0.05, R.beyaz);
  }
  return c.bitir();
}

/** Kale ağları; uv metre cinsindendir, doku her ağ gözünde tekrarlanır. */
export function kaleAgiYuzleri() {
  const konum: number[] = [], uv: number[] = [];
  const yuz = (a: Nokta, b: Nokta, e: Nokta, d: Nokta) => {
    const [g, y] = [uzaklik(a, b), uzaklik(a, d)];
    konum.push(...a, ...b, ...e, ...a, ...e, ...d);
    uv.push(0, 0, g, 0, g, y, 0, 0, g, y, 0, y);
  };
  for (const yon of [-1, 1]) {
    const [x, a] = [(yon * SAHA.boy) / 2, (yon * SAHA.boy) / 2 + yon * 2];
    yuz([a, 0, -3.66], [a, 0, 3.66], [a, 2.2, 3.66], [a, 2.2, -3.66]);
    yuz([a, 2.2, -3.66], [a, 2.2, 3.66], [x, 2.44, 3.66], [x, 2.44, -3.66]);
    for (const z of [-3.66, 3.66]) yuz([x, 0, z], [a, 0, z], [a, 2.2, z], [x, 2.44, z]);
  }
  return { konum, uv };
}

/** Kulübe ve Fenerium alt teras koltukları: seçilemez, yalnızca görünür. [konum, sahaya bakış yönü] */
export function ekKoltuklar(): { p: Nokta; n: [number, number] }[] {
  const liste: { p: Nokta; n: [number, number] }[] = [];
  for (const x of KULUBE.x) {
    for (let i = 0; i < KULUBE.koltuk; i++) {
      liste.push({ p: [x + ((i + 0.5) / KULUBE.koltuk - 0.5) * (KULUBE.boy - 0.8), 0.16, KULUBE.arkaZ + 0.42], n: [0, 1] });
    }
  }
  // Fenerium'un alt terası: adı doğrulanmadığı için seçilemez, tek sıra olarak görünür.
  const [p, q] = tribunHatti(6, KESIT.loca2.d, KESIT.loca2.y);
  const { adet, koltuk, aralik } = GRUP.loca2;
  for (let i = 0; i < adet; i++) for (let k = 0; k < koltuk; k++) {
    liste.push({ p: ara(p, q, (i + 0.5) / adet + ((k - koltuk / 2 + 0.5) * aralik) / uzaklik(p, q)), n: [0, 1] });
  }
  return liste;
}

/** Yazı levhası: merkez, okuyanın sağı ve yukarısı, metre cinsinden en ve boy. */
export type Etiket = { metin: string; merkez: Nokta; sag: Nokta; yukari: Nokta; en: number; boy: number };

/** Merdivenlerdeki sıra numaraları ve blok harfleri. */
export function tribunEtiketleri(bloklar: Blok[]): Etiket[] {
  const liste: Etiket[] = [];
  const UST: Nokta = [0, 1, 0];
  for (const kat of ["alt", "ust"] as const) {
    const sirali = siraliKat(bloklar, kat);
    sirali.forEach((blok, bi) => {
      const pay = katKesiti(blok).basamak / 2;
      const komsu = sirali[(bi + 1) % sirali.length];
      blok.siralar.forEach((s) => {
        const m = merdiven(blok, komsu, s.no);
        if (!m) return;
        const [nx, nz] = sahaYonu(s);
        const o = ara(m[0], m[1], 0.5);
        // Basamağın alnında: çıkan okur.
        liste.push({ metin: String(s.no), merkez: [o[0] + nx * 0.02, o[1] - pay / 2, o[2] + nz * 0.02], sag: [nz, 0, -nx], yukari: UST, en: pay * 1.7, boy: pay * 0.85 });
        // Basamağın üstünde: oturan ve inen okur.
        liste.push({ metin: String(s.no), merkez: [o[0] - nx * 0.18, o[1] + 0.012, o[2] - nz * 0.18], sag: [-nz, 0, nx], yukari: [nx, 0, nz], en: 0.44, boy: 0.22 });
      });
      // Kale arkası üst katında harf, bloğun ortasındaki girişin üstündedir.
      const oyuk = kat === "ust" ? blok.siralar.filter((x) => girisOrani(x)).at(-1) : undefined;
      if (oyuk) {
        const [t0, t1] = girisOrani(oyuk)!;
        const [mx, mz] = sahaYonu(oyuk);
        const m = ara(oyuk.bas, oyuk.son, (t0 + t1) / 2);
        liste.push({ metin: blok.harf, merkez: [m[0] - mx * 0.25, siraBul(blok, oyuk.no + 1)!.bas[1] + 0.12, m[2] - mz * 0.25], sag: [mz, 0, -mx], yukari: UST, en: 1.3, boy: 0.65 });
        return;
      }
      // Blok harfi: üst katta sağındaki tribün girişinin üstünde, alt katta ön parmaklıkta.
      const giris = kat === "ust" && merdiven(blok, komsu, GIRIS.son + 1) && !merdiven(blok, komsu, GIRIS.son);
      const s = giris ? siraBul(blok, GIRIS.son)! : blok.siralar[0];
      const [nx, nz] = sahaYonu(s);
      const o = giris ? ara(s.son, siraBul(komsu, GIRIS.son)!.bas, 0.5) : ara(s.bas, s.son, 0.5);
      // Girişi olmayan blokta alına veya köşe duvarına asılır.
      const [ileri, yukseklik] = giris ? [0.43, 0.38] : kat === "ust" ? (blok.tribun === "maraton" || blok.tribun === "fenerium" ? [0.95, -0.25] : [0.56, -0.05]) : s.no > 1 ? [0.55, 0.1] : [1.2, 0.46];
      liste.push({ metin: blok.harf, merkez: [o[0] + nx * ileri, o[1] + yukseklik, o[2] + nz * ileri], sag: [nz, 0, -nx], yukari: UST, en: 1.3, boy: 0.65 });
    });
  }
  return liste;
}

/** Bir bloğun koltuk numaraları: sırtlığın arkasında, arka sıradan okunur. */
export function koltukEtiketleri(blok: Blok): Etiket[] {
  return blok.siralar.flatMap((s) => {
    const [nx, nz] = sahaYonu(s);
    return Array.from({ length: s.adet }, (_, i) => {
      const [x, y, z] = koltukKonumu(s, s.ilkKoltuk + i);
      return { metin: String(grupYeri(blok, { blok: blok.id, sira: s.no, koltuk: s.ilkKoltuk + i })?.koltuk ?? s.ilkKoltuk + i), merkez: [x - nx * 0.285, y + 0.79, z - nz * 0.285] as Nokta, sag: [-nz, 0, nx] as Nokta, yukari: [-nx * 0.2, 0.98, -nz * 0.2] as Nokta, en: 0.15, boy: 0.075 };
    });
  });
}

/** Etiket atlası: 1-84 arası sayılar, ardından A-P harfleri; 10 × 10 göz. */
export const ATLAS = [...Array.from({ length: 84 }, (_, i) => String(i + 1)), ..."ABCDEFGHIJKLMNOP"];

export function etiketYuzleri(etiketler: Etiket[]) {
  const konum = new Float32Array(etiketler.length * 12);
  const uv = new Float32Array(etiketler.length * 8);
  const sira = new Uint32Array(etiketler.length * 6);
  etiketler.forEach((e, i) => {
    const goz = ATLAS.indexOf(e.metin);
    const [u, v] = [(goz % 10) / 10, 0.9 - Math.floor(goz / 10) / 10];
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([s, t], k) => {
      for (let j = 0; j < 3; j++) konum[i * 12 + k * 3 + j] = e.merkez[j] + (e.sag[j] * s * e.en + e.yukari[j] * t * e.boy) / 2;
      uv[i * 8 + k * 2] = u + (s > 0 ? 0.1 : 0);
      uv[i * 8 + k * 2 + 1] = v + (t > 0 ? 0.1 : 0);
    });
    sira.set([0, 1, 2, 0, 2, 3].map((k) => k + i * 4), i * 6);
  });
  return { konum, uv, sira };
}
