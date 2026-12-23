import { halka, KESIT } from "./halka.ts";
import type { Nokta } from "./tipler.ts";

export const HEDEF: Nokta = [0, 6, 0];
export const GENEL_FOV = 38;

/** Stadyumu saran noktalar: yer, saçak ve ana kirişler. */
export const CEVRE = [
  ...halka(KESIT.cephe.d, 0), ...halka(KESIT.cati.sacakD, KESIT.cati.sacakY), ...halka(KESIT.cati.anaD[1], KESIT.cati.tepe),
];

/**
 * Genel görünüm kamerası: stadyumun tamamı ekrana sığana kadar uzaklaşır.
 * Dikey ekranda stadyumun uzun ekseni de dikey durur, böylece daha büyük görünür.
 */
export function genelKamera(oran: number): Nokta {
  const dikey = oran < 0.8;
  const yatayAci = (dikey ? 72 : 180) * (Math.PI / 180);
  const egim = (dikey ? 54 : 46) * (Math.PI / 180);
  const yon: Nokta = [
    Math.cos(egim) * Math.sin(yatayAci), Math.sin(egim), Math.cos(egim) * Math.cos(yatayAci),
  ];
  const sag: Nokta = [Math.cos(yatayAci), 0, -Math.sin(yatayAci)];
  const yukari: Nokta = [yon[1] * sag[2], yon[2] * sag[0] - yon[0] * sag[2], -yon[1] * sag[0]];
  const carp = (a: Nokta, b: Nokta) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const ty = Math.tan((GENEL_FOV * Math.PI) / 360);
  let uzak = 0;
  for (const p of CEVRE) {
    const g: Nokta = [p[0] - HEDEF[0], p[1] - HEDEF[1], p[2] - HEDEF[2]];
    const derinlik = carp(g, yon);
    uzak = Math.max(uzak, derinlik + Math.abs(carp(g, sag)) / (ty * oran), derinlik + Math.abs(carp(g, yukari)) / ty);
  }
  // Yatayda tribün adlarına yer kalır; dar ekranda stadyum daha önemlidir.
  uzak *= dikey ? 1.06 : 1.2;
  return [HEDEF[0] + yon[0] * uzak, HEDEF[1] + yon[1] * uzak, HEDEF[2] + yon[2] * uzak];
}
