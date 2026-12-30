import { ara, uzaklik } from "./halka.ts";
import type { Blok, Nokta, Secim, Sira } from "./tipler.ts";

/** Oturan kişinin göz yüksekliği, metre. */
export const GOZ = 1.2;

const yuvarla = (n: number) => Math.round(n * 1000) / 1000;

/** Koltuğun sıra üzerindeki oranı (0-1). Merdiven ve kapı aralıklarını atlar. */
export function koltukOrani(sira: Sira, koltuk: number): number {
  const i = koltuk - sira.ilkKoltuk;
  const boy = uzaklik(sira.bas, sira.son);
  let bosluk = 0;
  let onceki = 0;
  for (const b of sira.bosluklar) {
    bosluk += b.genislik;
    if (b.sonra <= i) onceki += b.genislik;
  }
  const adim = (boy - bosluk) / sira.adet;
  return ((i + 0.5) * adim + onceki) / boy;
}

/** Sıradaki giriş oyuğunun başı ve sonu, sıra boyunun oranı olarak. Girişi olmayan sırada null. */
export function girisOrani(sira: Sira): [number, number] | null {
  const b = sira.bosluklar.find((x) => x.giris);
  if (!b) return null;
  const boy = uzaklik(sira.bas, sira.son);
  const t = (b.sonra * (boy - sira.bosluklar.reduce((n, x) => n + x.genislik, 0))) / sira.adet / boy;
  return [t, t + b.genislik / boy];
}

export function koltukKonumu(sira: Sira, koltuk: number): Nokta {
  return ara(sira.bas, sira.son, koltukOrani(sira, koltuk));
}

export function gozNoktasi(p: Nokta): Nokta {
  return [p[0], p[1] + GOZ, p[2]];
}

/** Sıradan sahaya bakan yatay birim yön [x, z]. */
export function sahaYonu(sira: Sira): [number, number] {
  const dx = sira.son[0] - sira.bas[0];
  const dz = sira.son[2] - sira.bas[2];
  const boy = Math.hypot(dx, dz);
  const n: [number, number] = [-dz / boy, dx / boy];
  const mx = sira.bas[0] + sira.son[0];
  const mz = sira.bas[2] + sira.son[2];
  return n[0] * mx + n[1] * mz > 0 ? [-n[0], -n[1]] : n;
}

/** Tıklanan noktadan geriye: önce en yakın sıra, sonra o sıradaki en yakın koltuk. */
export function enYakinKoltuk(blok: Blok, p: Nokta): Secim {
  let sira = blok.siralar[0];
  let enIyi = Infinity;
  for (const s of blok.siralar) {
    const [nx, nz] = sahaYonu(s);
    const u = Math.abs((p[0] - s.bas[0]) * nx + (p[2] - s.bas[2]) * nz);
    if (u < enIyi) [enIyi, sira] = [u, s];
  }
  const dx = sira.son[0] - sira.bas[0];
  const dz = sira.son[2] - sira.bas[2];
  const t = ((p[0] - sira.bas[0]) * dx + (p[2] - sira.bas[2]) * dz) / (dx * dx + dz * dz);
  let koltuk = sira.ilkKoltuk;
  let fark = Infinity;
  for (let k = sira.ilkKoltuk; k < sira.ilkKoltuk + sira.adet; k++) {
    const f = Math.abs(koltukOrani(sira, k) - t);
    if (f < fark) [fark, koltuk] = [f, k];
  }
  return { blok: blok.id, sira: sira.no, koltuk };
}

export function siraBul(blok: Blok, no: number): Sira | undefined {
  return blok.siralar.find((s) => s.no === no);
}

export function koltukVar(sira: Sira, koltuk: number): boolean {
  return Number.isInteger(koltuk) && koltuk >= sira.ilkKoltuk && koltuk < sira.ilkKoltuk + sira.adet;
}

export function ortaKoltuk(sira: Sira): number {
  return sira.ilkKoltuk + Math.floor(sira.adet / 2);
}

/** Bloğun ortasındaki koltuk: seçim yapılmamışken kullanılan başlangıç. */
export function varsayilanSecim(blok: Blok): Secim {
  const sira = blok.siralar[Math.floor(blok.siralar.length / 2)];
  return { blok: blok.id, sira: sira.no, koltuk: ortaKoltuk(sira) };
}

/** Sıra veya blok değişince koltuk numarasını yeni sıranın sınırları içinde tutar. */
export function sinirla(blok: Blok, siraNo: number, koltuk: number): Secim {
  const ilk = blok.siralar[0].no;
  const son = blok.siralar[blok.siralar.length - 1].no;
  const sira = siraBul(blok, Math.min(son, Math.max(ilk, siraNo)))!;
  const k = Math.min(sira.ilkKoltuk + sira.adet - 1, Math.max(sira.ilkKoltuk, koltuk));
  return { blok: blok.id, sira: sira.no, koltuk: k };
}

export function blokAdedi(blok: Blok): number {
  return blok.siralar.reduce((t, s) => t + s.adet, 0);
}

/** Koltuktan saha merkezine yatay uzaklık ve göz yüksekliği. */
export function manzaraOlcusu(blok: Blok, secim: Secim) {
  const p = koltukKonumu(siraBul(blok, secim.sira)!, secim.koltuk);
  return { uzaklik: yuvarla(Math.hypot(p[0], p[2])), yukseklik: yuvarla(p[1] + GOZ) };
}
