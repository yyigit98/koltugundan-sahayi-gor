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
 * Her ekranda plandaki gibi Maraton üstte, Fenerium altta durur.
 */
export function genelKamera(oran: number): Nokta {
  const dikey = oran < 0.8;
  const yatayAci = Math.PI;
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

/** Kamera cephenin dışında veya çatının üstünde mi. */
export const disarida = (p: { x: number; y: number; z: number }) => Math.abs(p.x) > 101 || Math.abs(p.z) > 84 || p.y > 52;

/**
 * Genel görünüm ile sokak arasındaki yol: doğru çizgi stadyumun içinden geçerdi, bu yüzden
 * merkezin çevresinde kısa yönden döner ve ortada yükselip uzaklaşır.
 */
export function disYol(a: Nokta, b: Nokta, t: number): Nokta {
  const [ra, rb] = [Math.hypot(a[0], a[2]), Math.hypot(b[0], b[2])];
  const [ta, tb] = [Math.atan2(a[2], a[0]), Math.atan2(b[2], b[0])];
  const fark = Math.atan2(Math.sin(tb - ta), Math.cos(tb - ta));
  const kabar = Math.sin(Math.PI * t) * Math.min(1, Math.abs(fark) + Math.abs(a[1] - b[1]) / 100);
  const r = ra + (rb - ra) * t + kabar * 45;
  const aci = ta + fark * t;
  return [Math.cos(aci) * r, a[1] + (b[1] - a[1]) * t + kabar * 30, Math.sin(aci) * r];
}
