import type { Nokta } from "./tipler.ts";

/** Ana sayfadaki kaydırmalı anlatının durakları; metinleri components/anasayfa/Anlati.tsx içindedir. */
export const DURAK = 6;
/** Anlatının sonunda oturulan koltuk. */
export const SON_KOLTUK = { blok: "fenerium-ust-d", sira: 10, koltuk: 16 };

/** `kay`: stadyumun ekranda metne yer açmak için kaydığı oran (sağa, yukarı). */
export type Kare = { konum: Nokta; bakis: Nokta; fov: number; kay: [number, number] };

const kutup = (yatay: number, egim: number, uzak: number): Nokta => {
  const [a, e] = [(yatay * Math.PI) / 180, (egim * Math.PI) / 180];
  return [Math.sin(a) * Math.cos(e) * uzak, Math.sin(e) * uzak, -Math.cos(a) * Math.cos(e) * uzak];
};

export function kareler(oran: number, goz: Nokta): Kare[] {
  const dik = oran < 1;
  // Dar ekranda stadyumun eni sığana kadar uzaklaşılır.
  const u = Math.max(1, 1.45 / oran) * (dik ? 0.9 : 1);
  const merkez: Nokta = [0, 10, 0];
  const dis = (yatay: number, egim: number, uzak: number, kay: number): Kare => ({ konum: kutup(yatay, egim, uzak * u), bakis: merkez, fov: 38, kay: dik ? [0, 0.17] : [kay, 0] });
  const ic = (konum: Nokta, bakis: Nokta, fov: number): Kare => ({ konum, bakis, fov: dik ? fov + 16 : fov, kay: [0, 0] });
  return [
    dis(-32, 27, 355, 0.19),
    dis(-10, 46, 350, 0.13),
    dis(0, 84, 385, 0.05),
    ic([0, 17, -36], [0, 19, 66], 52),
    ic([-26, 2.2, -10], [52.5, 5, 3], 52),
    ic(goz, [0, 0, 2], 60),
  ];
}

const yumusak = (t: number) => t * t * (3 - 2 * t);
const sikistir = (t: number) => Math.min(1, Math.max(0, t));

/** Her durakta kısa süre beklenir; aradaki yol yumuşak başlar ve biter. */
export function kareBul(k: Kare[], t: number): Kare {
  const i = Math.min(k.length - 2, Math.max(0, Math.floor(t)));
  const e = yumusak(sikistir((t - i - 0.12) / 0.76));
  const [a, b] = [k[i], k[i + 1]];
  const ara = <T extends number[]>(x: T, y: T) => x.map((n, j) => n + (y[j] - n) * e) as T;
  return { konum: ara(a.konum, b.konum), bakis: ara(a.bakis, b.bakis), fov: a.fov + (b.fov - a.fov) * e, kay: ara(a.kay, b.kay) };
}

/** Çatının görünürlüğü: ikinci durakta kalkar, koltuğa otururken geri gelir. */
export const catiGucu = (t: number) => (t < 3 ? 1 - yumusak(sikistir((t - 0.75) / 0.75)) : yumusak(sikistir((t - 4.3) / 0.5)));
