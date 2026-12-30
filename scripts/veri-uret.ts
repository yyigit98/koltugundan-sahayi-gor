/**
 * Yaklaşık koltuk ve LED verisini üretir: npm run veri
 * `dogrulandi: true` olan bloklar ve şeritler ile LED içerik listesi korunur, üzerine yazılmaz.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { ara, duzKenar, GIRIS, halka, KALE_GIRIS, KAPI, katKesiti, KESIT, KOLTUK_ARALIGI, KOSE_ACIKLIGI, ledHatti, MERDIVEN, SAHA, TRIBUN, tribunHatti, uzaklik } from "../lib/halka.ts";
import { GRUP } from "../lib/loca.ts";
import { kuleYuzu } from "../lib/yapi.ts";
import type { Blok, Kat, LedVerisi, Nokta, Pano, Sira, StadyumVerisi, Tribun } from "../lib/tipler.ts";

const BLOKLAR = new URL("../data/bloklar.2026-27.json", import.meta.url);
const LED = new URL("../data/led.json", import.meta.url);
const oku = <T,>(yol: URL): T | null => (existsSync(yol) ? JSON.parse(readFileSync(yol, "utf8")) : null);
const yuvarla = (p: Nokta) => p.map((n) => Math.round(n * 100) / 100) as Nokta;

/**
 * Çevre sırasıyla parçalar: çevrenin `kenar` köşesinden başlar, `adim` köşe ilerler.
 * Kale arkaları köşeleri de kapsar. Harfler alt katta I-P, üst katta A-H (12numara.org ve Ticketfoni uyuşuyor).
 */
type Parca = { kenar: number; adim: number; blok: number; sutunlar?: number[] };
/**
 * Uzun tribünlerin alt katında blok başına koltuk sütunu, A'dan I'ya (fotoğraf): Maraton'da kapılı E geniş, iki yanı dar;
 * Fenerium'da tünelin üstündeki E komşularının yaklaşık iki katı. E'nin iki yanındaki merdiven `GENIS` kadar geniştir.
 */
const ALT_SUTUN = { maraton: [32, 32, 31, 30, KAPI.sutun, 30, 31, 32, 32], fenerium: [29, 29, 29, 29, 54, 29, 29, 29, 29] };
const GENIS = 0.92;
const uzun = (kenar: number) => (): Parca[] => [{ kenar, adim: 1, blok: 9 }];
const altli = (kenar: number, sutunlar: number[]) => (kat: Kat) => uzun(kenar)().map((p) => (kat === "alt" ? { ...p, sutunlar } : p));
const kale = (duz: number) => (kat: Kat): Parca[] => [
  // Üst katta köşenin uzun tribüne bakan yarısı kuledir.
  kat === "alt" ? { kenar: duz - 2, adim: 2, blok: 1 } : { kenar: duz - 1, adim: 1, blok: 1 },
  { kenar: duz, adim: 1, blok: 6 },
  { kenar: duz + 1, adim: kat === "alt" ? 2 : 1, blok: 1 },
];
const TRIBUNLER: [Tribun, (kat: Kat) => Parca[]][] = [["maraton", altli(0, ALT_SUTUN.maraton)], ["guney", kale(3)], ["fenerium", altli(6, ALT_SUTUN.fenerium)], ["kuzey", kale(9)]];

const eski = new Map((oku<StadyumVerisi>(BLOKLAR)?.bloklar ?? []).map((b) => [b.id, b]));
const bloklar: Blok[] = [];

for (const [tribun, parcalar] of TRIBUNLER) {
  for (const kat of ["alt", "loca2", "loca1", "k1907", "ust"] as Kat[]) {
    const loca = kat !== "alt" && kat !== "ust";
    if (loca && tribun !== (kat === "k1907" ? "fenerium" : "maraton")) continue;
    const kaleArkasi = tribun === "guney" || tribun === "kuzey";
    const olcu = katKesiti({ kat, tribun });
    let harfNo = kaleArkasi && kat === "alt" ? 8 : 0;
    for (const { kenar, adim, blok: blokSayisi, sutunlar } of loca ? [{ kenar: parcalar(kat)[0].kenar, adim: 1, blok: 1 }] : parcalar(kat)) {
      const kose = !duzKenar(kenar);
      for (let b = 0; b < blokSayisi; b++) {
        const harf = loca ? "" : String.fromCharCode(65 + harfNo++);
        const id = loca ? `${tribun}-${kat === "k1907" ? "1907" : `loca-${kat.slice(-1)}`}` : `${tribun}-${kat}-${harf.toLowerCase()}`;
        const siralar: Sira[] = [];
        for (let s = kose && kat === "alt" ? KOSE_ACIKLIGI.sira : 0; s < olcu.sira; s++) {
          const [d, y] = [olcu.d + s * olcu.derinlik, olcu.y + s * olcu.basamak];
          const h = halka(d, y);
          // Alt köşe bloğu iki tribünün uçlarını düz çizgiyle birleştirir.
          const uclar = (a: number, c: number): [Nokta, Nokta] => [tribunHatti(a, d, y)[1], tribunHatti(c % 12, d, y)[0]];
          const [p, q] = !kose ? tribunHatti(kenar, d, y) : adim === 1 ? [h[kenar], h[(kenar + 1) % 12]] : uclar(kenar - 1, kenar + 2);
          const boy = uzaklik(p, q);
          if (loca) {
            const { adet: n, koltuk, aralik } = GRUP[kat];
            const bosluk = yuvarla([boy / n - koltuk * aralik, 0, 0])[0];
            const yari = (n * koltuk * aralik + (n - 1) * bosluk) / 2 / boy;
            siralar.push({
              no: s + 1, bas: yuvarla(ara(p, q, 0.5 - yari)), son: yuvarla(ara(p, q, 0.5 + yari)), ilkKoltuk: 1, adet: n * koltuk,
              bosluklar: Array.from({ length: n - 1 }, (_, i) => ({ sonra: (i + 1) * koltuk, genislik: bosluk })),
            });
            continue;
          }
          // Üst katta blok başına 28 koltuk; köşe bloklarında genişlik ne kadarsa ondan bir eksik (toplam TFF kapasitesini aşmasın).
          const aralik = kat === "ust" ? 0.49 : KOLTUK_ARALIGI;
          const sutun = sutunlar?.[b] ?? Math.min(Math.floor((boy / blokSayisi - MERDIVEN) / aralik) - (kose && kat === "ust" ? 1 : 0), kat === "ust" && !kose ? 28 : Infinity);
          // Sütun sayısı verilen katta blok genişlikleri koltukla orantılıdır, kalan pay merdivenlere eşit dağılır.
          const pay = sutunlar ? (boy - 2 * GENIS - sutunlar.reduce((t, n) => t + n) * aralik) / blokSayisi : 0;
          const orta = sutunlar ? (sutunlar.slice(0, b).reduce((t, n) => t + n * aralik + pay, 0) + (Number(b > 3) + Number(b > 4)) * GENIS + (sutun * aralik + pay) / 2) / boy : (b + 0.5) / blokSayisi;
          const yari = (sutun * aralik) / 2 / boy;
          // Üst katta tribün girişine bakan uçlar, alt köşede açıklığa bakan uç kısalır.
          const giriste = !kaleArkasi && kat === "ust" && s + 1 >= GIRIS.ilk && s + 1 <= GIRIS.son;
          const acik = kat === "alt" && s < KOSE_ACIKLIGI.sira && (kenar === 3 || kenar === 9);
          const [solKes, sagKes] = [b === 0, b === blokSayisi - 1].map((ucta) => (giriste && !ucta ? GIRIS.koltuk : acik && ucta ? KOSE_ACIKLIGI.koltuk : 0));
          // İçinden geçilen girişler: Maraton Alt E'nin kapısı ve kale arkası üst katının blok ortaları.
          const oyuk = id === KAPI.blok ? KAPI : kaleArkasi && kat === "ust" && !kose ? { ...KALE_GIRIS, solda: (sutun - KALE_GIRIS.koltuk) / 2 } : null;
          siralar.push({
            no: s + 1,
            bas: yuvarla(ara(p, q, orta - yari + (solKes * aralik) / boy)),
            son: yuvarla(ara(p, q, orta + yari - (sagKes * aralik) / boy)),
            ilkKoltuk: 1,
            // Fenerium Alt E'yi tünelin üstünden çıkan orta merdiven ikiye böler.
            ...(id === "fenerium-alt-e" ? { adet: sutun - 2, bosluklar: [{ sonra: sutun / 2 - 1, genislik: 2 * aralik }] }
              : oyuk && s < oyuk.son ? { adet: sutun - oyuk.koltuk, bosluklar: [{ sonra: oyuk.solda, genislik: Math.round(oyuk.koltuk * aralik * 100) / 100, giris: true as const }] } : { adet: sutun - solKes - sagKes, bosluklar: [] }),
          });
        }
        const yeni: Blok = {
          id, tribun, kat, harf,
          ...(id === "fenerium-ust-e" ? { renk: "beyaz", tip: "basin" } as const : { renk: "lacivert" } as const),
          desen: kat === "alt" ? (["maraton-alt-d", "maraton-alt-f"].includes(id) ? "adidas" : ["guney-alt-l", "guney-alt-m"].includes(id) ? "spor-toto" : null)
            : kat !== "ust" ? null : tribun === "maraton" ? ("CDEFG".includes(harf) ? "fenerbahce" : null)
            : tribun !== "fenerium" ? null : "BCD".includes(harf) ? "fener" : "FGH".includes(harf) ? "bahce" : null,
          dogrulandi: false,
          ...(id === "maraton-alt-e" && {
            beklenenAdet: 704,
            kaynak: "Koltuk toplamı: beIN Sports, 7 Temmuz 2026. Sıra düzeni ve konum yaklaşık.",
          }),
          siralar,
        };
        const kayit = eski.get(id);
        bloklar.push(kayit?.dogrulandi ? kayit : yeni);
      }
    }
  }
}

const veri: StadyumVerisi = {
  surum: "2026-27",
  // Fenerium Üst'te yazı, ortadaki basın bölümüyle ikiye ayrılır.
  desenler: [...([["fenerbahce", "FENERBAHÇE"], ["fener", " FENER"], ["bahce", "BAHÇE "]] as const).map(([id, metin]) => ({
    id, metin, renk: "sari" as const, tabanSira: 9, bloklar: bloklar.filter((b) => b.desen === id).map((b) => b.id),
  })),
  // Tribün fotoğrafından: FENERBAHÇE yazısının altında iki logo, Güney Alt'ta SPOR TOTO.
  { id: "adidas", metin: "adidas", renk: "sari" as const, tabanSira: 7, bloklar: ["maraton-alt-d", "maraton-alt-f"], kaliplar: ["adidas", "adidas"] },
  { id: "spor-toto", metin: "SPOR TOTO", renk: "sari" as const, tabanSira: 7, bloklar: ["guney-alt-l", "guney-alt-m"], kaliplar: ["spor", "toto"] }],
  bloklar,
};
// Her sıra tek satırda: elle düzeltmesi ve git farkı okunaklı kalır.
const metin = JSON.stringify(veri, null, 1)
  .replace(/\{\s+"no"[\s\S]*?"bosluklar": \[[\s\S]*?\]\s+\}/g, (s) => s.replace(/\s+/g, " "));
writeFileSync(BLOKLAR, metin + "\n");

const eskiLed = oku<LedVerisi>(LED);
const seritler: LedVerisi["seritler"] = [
  { id: "loca", yukseklik: 0.8, dogrulandi: false, aktif: true, kapali: true,
    video: { kaynak: "/led/fbsk-app.mp4", afis: "/led/fbsk-app.webp", oran: 24 },
    yol: ledHatti(0.12, KESIT.loca.led).map(yuvarla) },
  { id: "ust-kenar", yukseklik: 0.8, dogrulandi: false, aktif: false, kapali: true,
    yol: halka(KESIT.ust.d - 0.62, KESIT.loca.tavan + 0.1).map(yuvarla) },
  // Kale arkaları ve Maraton önü; yedek kulübelerinin olduğu Fenerium önü açık.
  // Çizgiden 5,7 m geride: ilk sıradan taç ve kale çizgisi panonun üstünden görünür.
  { id: "saha-kenari", yukseklik: 0.8, dogrulandi: false, aktif: true, kapali: false, kasa: true,
    yol: ([[1, -1], [1, 1], [-1, 1], [-1, -1]] as const).map(([x, z]) => yuvarla([x * (SAHA.boy / 2 + 5.7), 0.17, z * (SAHA.en / 2 + 5.7)])) },
];
// Çatı altındaki panolar: üst tribünün arka duvarının önünde, son sıranın başları üzerinde.
const PANO_D = KESIT.ust.d + KESIT.ust.sira * KESIT.ust.derinlik - 0.5;
const PANO_Y = KESIT.kaleUst.y + KESIT.kaleUst.sira * KESIT.kaleUst.basamak + 1.35;
const panoSirasi = (kenar: number, ad: string, adet: number, genislik: number, yukseklik: number, gorsel: (i: number) => Partial<Pano>): Pano[] => {
  const h = halka(PANO_D, PANO_Y);
  const [p, q] = [h[kenar], h[(kenar + 1) % 12]];
  const yari = genislik / 2 / uzaklik(p, q);
  return Array.from({ length: adet }, (_, i) => {
    const o = (i + 0.5) / adet;
    return {
      id: adet > 1 ? `${ad}-${i + 1}` : ad, sol: yuvarla(ara(p, q, o - yari)), sag: yuvarla(ara(p, q, o + yari)),
      yukseklik, gorsel: null, aktif: true, dogrulandi: false, ...gorsel(i),
    };
  });
};
const URETILEN = new Set(["reklam-seridi", "reklam-portalgrup", "afis", "skorbord", "kule", "stat-adi", "bayraklar"].map((a) => `/pano/${a}.webp`));
const panolar: Pano[] = [
  // Kale arkasında uçtan uca tek şerit; önünde 2,2 m arayla koyu dikmeler.
  ...([[3, "guney"], [9, "kuzey"]] as const).flatMap(([kenar, ad]) =>
    panoSirasi(kenar, `reklam-${ad}`, 1, 2 * TRIBUN.kisa - 1, 3.4, () => ({ gorsel: "/pano/reklam-portalgrup.webp", dikme: 2.2 }))),
  // Şerit köşeyi dönüp kuleye kadar sürer; aynı görselin logolu gözünü kullanır.
  ...([[2, 0], [4, 0.5], [8, 0.5], [10, 0]] as const).flatMap(([kenar, u]) => {
    const h = halka(PANO_D);
    const boy = uzaklik(h[kenar], h[kenar + 1]) - 1;
    return panoSirasi(kenar, `reklam-kose-${kenar}`, 1, boy, 3.4, () => ({ gorsel: "/pano/reklam-portalgrup.webp", dikme: 2.2, kesit: [u, u + 0.25] }));
  }),
  // Dört köşe kulesinde üstte afiş, altta skorbord: 46,8 m², 1790 × 1662 oranı (Türkgün, 16 Haziran 2025).
  ...[0, 1, 2, 3].flatMap((k) => {
    const [p, q] = kuleYuzu(k);
    return ([["afis", 29.6, 7.4, 0], ["skorbord", 22.3, 6.59, 0.5]] as const).map(([ad, y, yukseklik, u]) => ({
      id: `${ad}-${k + 1}`, sol: yuvarla([p[0], y, p[2]]), sag: yuvarla([q[0], y, q[2]]), yukseklik,
      gorsel: "/pano/kule.webp", kesit: [u, u + 0.5] as [number, number], aktif: true, dogrulandi: false,
    }));
  }),
  // Stat adı: Fenerium Alt E'nin üstünde, iki kapının arasında.
  { id: "stat-adi", sol: [-6.9, 11.15, -(TRIBUN.onZ + 16)] as Nokta, sag: [6.9, 11.15, -(TRIBUN.onZ + 16)] as Nokta, yukseklik: 0.95, gorsel: "/pano/stat-adi.webp", aktif: true, dogrulandi: false },
  // Kale arkası panolarının üstünde bayraklar.
  ...([[3, "guney"], [9, "kuzey"]] as const).flatMap(([kenar, ad]) =>
    panoSirasi(kenar, `bayrak-${ad}`, 9, 2.1, 1.4, (i) => ({ gorsel: "/pano/bayraklar.webp", kesit: i === 4 ? [0.5, 1] : [0, 0.5], bayrak: true })).map((p) => ({
      ...p, sol: [p.sol[0], p.sol[1] + 3.9, p.sol[2]] as Nokta, sag: [p.sag[0], p.sag[1] + 3.9, p.sag[2]] as Nokta,
    }))),
];
const led: LedVerisi = {
  seritler: seritler.map((s) => eskiLed?.seritler.find((e) => e.id === s.id && e.dogrulandi) ?? s),
  // Panonun görseli elle değiştirilmiş olabilir: konum yenilenir, içerik korunur.
  panolar: panolar.map((p) => {
    const e = eskiLed?.panolar?.find((x) => x.id === p.id);
    if (!e) return p;
    if (e.dogrulandi) return e;
    // Üretilen adlardan biri değilse kullanıcının kendi görselidir.
    const kendi = e.gorsel === null || !URETILEN.has(e.gorsel);
    return { ...p, aktif: e.aktif, ...(kendi && { gorsel: e.gorsel, kesit: e.kesit }) };
  }),
  icerikler: eskiLed?.icerikler ?? [
    { id: "portalgrup", gorsel: "/led/portalgrup.webp", sure: 8 },
    { id: "portalgrup-acik", gorsel: "/led/portalgrup-acik.webp", sure: 8 },
    { id: "sponsor-1", gorsel: null, sure: 8 },
  ],
};
writeFileSync(LED, JSON.stringify(led, null, 2).replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+),\s+(-?[\d.]+)\s+\]/g, "[$1, $2, $3]") + "\n");

const toplam = bloklar.reduce((t, b) => t + b.siralar.reduce((a, s) => a + s.adet, 0), 0);
console.log(`${bloklar.length} blok, ${toplam.toLocaleString("tr-TR")} koltuk (üst sınır, TFF: 47.430)`);
