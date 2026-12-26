import { halka, KESIT } from "./halka.ts";
import type { Nokta } from "./tipler.ts";

export const HEDEF: Nokta = [0, 6, 0];
export const GENEL_FOV = 38;

/** Stadyumu saran noktalar: yer, saçak ve ana kirişler. */
export const CEVRE = [
  ...halka(KESIT.cephe.d, 0), ...halka(KESIT.cati.sacakD, KESIT.cati.sacakY), ...halka(KESIT.cati.anaD[1], KESIT.cati.tepe),
];

/** Koltukların dış sınırı: blok görünümünde çatı yoktur, yalnızca tribünler sığmalıdır. */
const KOLTUK_CEVRESI = halka(KESIT.ust.d + KESIT.ust.sira * KESIT.ust.derinlik, KESIT.ust.y + KESIT.ust.sira * KESIT.ust.basamak);

/**
 * Genel görünüm kamerası: stadyumun tamamı ekrana sığana kadar uzaklaşır.
 * Her ekranda plandaki gibi Maraton üstte, Fenerium altta durur.
 */
export function genelKamera(oran: number): Nokta {
  // Yatayda tribün adlarına yer kalır; dar ekranda stadyum daha önemlidir.
  return sigdir(oran, oran < 0.8 ? 54 : 46, CEVRE, oran < 0.8 ? 1.06 : 1.2);
}

/** Blok görünümü: tribünlere neredeyse tam tepeden, plan gibi bakar. */
export const blokKamera = (oran: number): Nokta => sigdir(oran, 85, KOLTUK_CEVRESI, 1.03);

/** Kameranın hedefe uzaklığından blok görünümü açık mı; sınırda titremesin diye çıkış eşiği daha uzaktadır. */
export function blokGorunumu(uzak: number, oran: number, acik: boolean): boolean {
  const [genel, blok] = [genelKamera(oran), blokKamera(oran)].map((p) => Math.hypot(p[0] - HEDEF[0], p[1] - HEDEF[1], p[2] - HEDEF[2]));
  return uzak < blok + (genel - blok) * (acik ? 0.7 : 0.4);
}

function sigdir(oran: number, derece: number, noktalar: Nokta[], pay: number): Nokta {
  const yatayAci = Math.PI;
  const egim = derece * (Math.PI / 180);
  const yon: Nokta = [
    Math.cos(egim) * Math.sin(yatayAci), Math.sin(egim), Math.cos(egim) * Math.cos(yatayAci),
  ];
  const sag: Nokta = [Math.cos(yatayAci), 0, -Math.sin(yatayAci)];
  const yukari: Nokta = [yon[1] * sag[2], yon[2] * sag[0] - yon[0] * sag[2], -yon[1] * sag[0]];
  const carp = (a: Nokta, b: Nokta) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const ty = Math.tan((GENEL_FOV * Math.PI) / 360);
  let uzak = 0;
  for (const p of noktalar) {
    const g: Nokta = [p[0] - HEDEF[0], p[1] - HEDEF[1], p[2] - HEDEF[2]];
    const derinlik = carp(g, yon);
    uzak = Math.max(uzak, derinlik + Math.abs(carp(g, sag)) / (ty * oran), derinlik + Math.abs(carp(g, yukari)) / ty);
  }
  uzak *= pay;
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
