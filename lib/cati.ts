import { KESIT } from "./halka.ts";
import type { Nokta } from "./tipler.ts";
import { type Ag, catiDilimleri, catiKotu, halkada, R } from "./yapi.ts";

/**
 * Çatı örtüsü. Ölçüler hava fotoğrafından: uzun kenarda 13 dilim, her dilim ana kirişin
 * hattında ikiye bölünen iki kabarık membran yastık.
 */
type Dilim = { kenar: number; t0: number; t1: number };

/** Yastığın üzerindeki nokta: s dilim boyunca, d halkadan dışarı doğru. */
function yastik({ kenar, t0, t1 }: Dilim, s: number, d: number): Nokta {
  const { onD, sacakD, ortaD } = KESIT.cati;
  const r = d <= ortaD ? (d - onD) / (ortaD - onD) : (d - ortaD) / (sacakD - ortaD);
  const kabarma = 2.6 * Math.max(0, 4 * s * (1 - s)) ** 0.75 * (0.28 + 0.72 * Math.sin(Math.PI * Math.min(1, Math.max(0, r))) ** 0.8);
  return halkada(d, catiKotu(d) + kabarma, kenar, t0 + (t1 - t0) * s);
}

const cikar = (a: Nokta, b: Nokta): Nokta => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
function dikme(a: Nokta, b: Nokta): Nokta {
  const n: Nokta = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const boy = Math.hypot(...n) * (n[1] < 0 ? -1 : 1) || 1;
  return [n[0] / boy, n[1] / boy, n[2] / boy];
}

/** Yumuşak normalli membran; yüzler yukarı bakar. */
export function catiAgi(): Ag & { normal: Float32Array } {
  const { onD, sacakD, ortaD } = KESIT.cati;
  const konum: number[] = [], normal: number[] = [], renk: number[] = [];
  const [NS, NR] = [8, 5];
  for (const dilim of catiDilimleri()) {
    for (const [d0, d1] of [[onD, ortaD], [ortaD, sacakD]]) {
      const kose = (i: number, j: number) => {
        const [s, d] = [i / NS, d0 + ((d1 - d0) * j) / NR];
        const e = 0.02;
        // Türev yastığın içinde kalan taraftan alınır; dikişte keskin vadi oluşur.
        const [s0, s1] = [Math.max(0, s - e), Math.min(1, s + e)];
        const [a, b] = [Math.max(d0 + 0.01, d - 0.3), Math.min(d1 - 0.01, d + 0.3)];
        return { p: yastik(dilim, s, d), n: dikme(cikar(yastik(dilim, s1, d), yastik(dilim, s0, d)), cikar(yastik(dilim, s, b), yastik(dilim, s, a))) };
      };
      for (let i = 0; i < NS; i++) for (let j = 0; j < NR; j++) {
        const [a, b, c, d] = [kose(i, j), kose(i + 1, j), kose(i + 1, j + 1), kose(i, j + 1)];
        // Vadi hattı kirli ve gölgeli durur.
        const ton = (k: number) => (k === 0 || k === NS ? R.membranVadi : R.membran);
        for (const [v, k] of [[a, i], [b, i + 1], [c, i + 1], [a, i], [c, i + 1], [d, i]] as const) {
          konum.push(...v.p);
          normal.push(...v.n);
          renk.push(...ton(k));
        }
      }
    }
  }
  return { konum: new Float32Array(konum), normal: new Float32Array(normal), renk: new Float32Array(renk) };
}

/**
 * Çatıdaki yazı: her harf bir dilimde. Fotoğrafta ikisi de aynı yönden okunur:
 * MUSTAFA KEMAL Maraton'da sahaya sırtını, ATATÜRK Fenerium'da sahaya yüzünü döner.
 * `d` harfin iç ve dış kenarının çatı ağzına göre uzaklığıdır.
 */
export const CATI_YAZILARI = [
  { metin: "MUSTAFA KEMAL", kenar: 0, satir: 0, d: [6, 14.5], ters: false },
  { metin: "ATATÜRK", kenar: 6, satir: 1, d: [5.5, 17.5], ters: true },
] as const;
/** Yazı görselindeki göz sayısı (yatay, dikey). */
export const YAZI_GOZU = [13, 2] as const;

/**
 * `tavan`: yazının tribünden görünen gölgesi. Yastıkların içine çökmez, dikişlerin hizasında düz
 * durur; yoksa yandan bakınca dikişler harfleri keser.
 */
export function catiYaziYuzleri(tavan = false) {
  const konum: number[] = [], uv: number[] = [];
  const [NS, NR] = tavan ? [1, 1] : [8, 5];
  for (const y of CATI_YAZILARI) {
    const dilimler = catiDilimleri().filter((x) => x.kenar === y.kenar);
    const harfler = [...y.metin];
    const ilk = Math.floor((dilimler.length - harfler.length) / 2);
    harfler.forEach((h, i) => {
      if (h === " ") return;
      const dilim = dilimler[y.ters ? dilimler.length - 1 - ilk - i : ilk + i];
      // a, b: harf gözünde soldan sağa ve aşağıdan yukarıya oran.
      const nokta = (a: number, b: number) => {
        const s = 0.1 + 0.8 * (y.ters ? 1 - a : a);
        const o = y.ters ? 1 - b : b;
        const d = KESIT.cati.onD + y.d[0] + (y.d[1] - y.d[0]) * o;
        const p = tavan ? halkada(d, catiKotu(d) - 0.12, dilim.kenar, dilim.t0 + (dilim.t1 - dilim.t0) * s) : yastik(dilim, s, d);
        konum.push(p[0], p[1] + (tavan ? 0 : 0.18), p[2]);
        uv.push((i + a) / YAZI_GOZU[0], 1 - (y.satir + 1 - b) / YAZI_GOZU[1]);
      };
      for (let j = 0; j < NS; j++) for (let k = 0; k < NR; k++) {
        const [a0, a1, b0, b1] = [j / NS, (j + 1) / NS, k / NR, (k + 1) / NR];
        for (const [a, b] of [[a0, b0], [a1, b0], [a1, b1], [a0, b0], [a1, b1], [a0, b1]]) nokta(a, b);
      }
    });
  }
  return { konum, uv };
}

