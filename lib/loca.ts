import { ara, KESIT, tribunHatti } from "./halka.ts";
import type { Blok, Secim } from "./tipler.ts";
import { type Ag, Cizici, R, yukselt } from "./yapi.ts";

/**
 * Orta katlar tek uzun blok olarak çizilir, seçimde gruplara ayrılır: locada numara, 1907'de harf.
 * Grup sayıları 12numara.org ile aynıdır; grup başına koltuk ve 1907'nin sıra sayısı varsayımdır.
 * Loca 1 kuzeyden 1'le, Loca 2 güneyden 101'le başlar; koltuklar hep sahadan bakınca soldan sağadır.
 */
export const GRUP = {
  loca1: { adet: 34, koltuk: 6, aralik: 0.52, etiket: "Loca", ad: (x: number) => String(x + 1) },
  loca2: { adet: 30, koltuk: 6, aralik: 0.52, etiket: "Loca", ad: (x: number) => String(130 - x) },
  k1907: { adet: 14, koltuk: 17, aralik: 0.5, etiket: "Blok", ad: (x: number) => String.fromCharCode(65 + x) },
};

export const grupBul = (b: Blok) => (b.kat === "alt" || b.kat === "ust" ? null : GRUP[b.kat]);

/** Sıradaki koltuk numarasından grup ve grubun içindeki koltuk. Gruplanmayan blokta null. */
export function grupYeri(b: Blok, s: Secim) {
  const g = grupBul(b);
  if (!g) return null;
  const x = Math.floor((s.koltuk - 1) / g.koltuk);
  return { grup: g, x, no: g.ad(x), koltuk: ((s.koltuk - 1) % g.koltuk) + 1 };
}

const ARKA = 20.6;
const BASAMAK = 18.3;
const KATLAR = [KESIT.loca2, KESIT.loca1].map((k, i) => ({ y: k.y, tavan: i ? KESIT.loca.tavan - 0.05 : KESIT.loca.led - 0.05 }));

/** İki katlı loca terasları. */
export function locaAgi(): Ag {
  const c = new Cizici();
  for (const kenar of [0, 6]) {
    const hat = (d: number, y: number) => tribunHatti(kenar, d, y);
    const serit = (d0: number, y0: number, d1: number, y1: number, r: typeof R.beyaz) => {
      const [[a, b], [e, f]] = [hat(d0, y0), hat(d1, y1)];
      c.dortgen(a, b, f, e, r);
    };
    for (const [katNo, { y, tavan }] of KATLAR.entries()) {
      const adet = kenar === 0 && katNo ? GRUP.loca1.adet : GRUP.loca2.adet;
      // 1907'de dört basamak, diğer teraslarda iki.
      const { d, sira, derinlik, basamak } = kenar === 6 && katNo ? KESIT.k1907 : { ...KESIT.loca1, d: BASAMAK - 1.1 };
      const ust = y + (sira - 1) * basamak;
      serit(16.2, y, d - 0.4, y, R.sacak);
      for (let i = 0; i < sira; i++) {
        const [d0, d1] = [d - 0.4 + i * derinlik, i === sira - 1 ? ARKA : d - 0.4 + (i + 1) * derinlik];
        serit(d0, y + i * basamak, d1, y + i * basamak, R.sacak);
        if (i) serit(d0, y + (i - 1) * basamak, d0, y + i * basamak, R.locaKoyu);
      }
      const cam = ust + Math.min(1.75, tavan - ust - 0.55);
      serit(16.2, tavan, ARKA, tavan, R.boslukTavan);
      serit(ARKA, ust, ARKA, tavan, R.locaKoyu);

      // Bir locanın cephesi: koyu cam ve kapı; loş durur. Yüzeyler duvardan sırayla öne çıkar.
      const yuz = (o: number, t0: number, t1: number, y0: number, y1: number, r: typeof R.beyaz) => {
        const [p, q] = hat(ARKA - o, 0);
        const n = (t: number, h: number) => yukselt(ara(p, q, t / adet), h);
        c.dortgen(n(t0, y0), n(t1, y0), n(t1, y1), n(t0, y1), r);
      };
      for (let i = 0; i < adet; i++) {
        yuz(0.04, i + 0.08, i + 0.62, ust + 0.05, cam, R.camKoyu);
        yuz(0.04, i + 0.7, i + 0.92, ust, cam, i % 3 ? R.camKoyu : R.kapi);
        yuz(0.06, i + 0.34, i + 0.36, ust, cam, R.kolon);
        // Fotoğraftaki gri kolonlar: iki locada bir, koltukların gerisinde.
        const [p, q] = hat(ARKA - 0.3, ust);
        const k = ara(p, q, i / adet);
        if (i % 2 === 0) c.cubuk(k, yukselt(k, tavan), 0.4, R.celikKoyu);
        // Döşeme alnının altında küçük beyaz lamba.
        const [a, b] = hat(16.05, tavan - 0.1);
        if (i % 3 === 0) c.cubuk(ara(a, b, (i + 0.45) / adet), ara(a, b, (i + 0.55) / adet), 0.14, R.beyaz);
      }
      // Cam korkuluğun çelik küpeştesi ve dikmeleri.
      const [p, q] = hat(16.5, y);
      c.cubuk(yukselt(p, y + 0.98), yukselt(q, y + 0.98), 0.045, R.celik);
      for (let i = 0; i <= 90; i++) {
        const o = ara(p, q, i / 90);
        c.cubuk(o, yukselt(o, y + 0.98), 0.03, R.celik);
      }
    }
  }
  return c.bitir();
}

/** Teras korkuluğunun camı; ayrı ve saydam çizilir, görüşü kapatmaz. */
export function locaCamAgi(): Ag {
  const c = new Cizici();
  for (const kenar of [0, 6]) for (const { y } of KATLAR) {
    const [p, q] = tribunHatti(kenar, 16.46, y + 0.06);
    c.dortgen(p, q, yukselt(q, y + 0.92), yukselt(p, y + 0.92), R.beyaz);
  }
  return c.bitir();
}
