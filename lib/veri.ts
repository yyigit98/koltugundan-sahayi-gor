import ham from "../data/paket.json";
import hamLed from "../data/led.json";
import { locaMi, locaYeri } from "./loca.ts";
import { ac, type Paket } from "./paket.ts";
import type { Blok, Desen, Kat, LedVerisi, Secim, Tribun } from "./tipler.ts";

const veri = ac(ham as unknown as Paket);
export const led = hamLed as unknown as LedVerisi;

export const surum = veri.surum;
export const bloklar = veri.bloklar;
const dizin = new Map(bloklar.map((b) => [b.id, b]));
const desenler = new Map(veri.desenler.map((d) => [d.id, d]));

export const blokBul = (id: string): Blok | undefined => dizin.get(id);
export const desenBul = (b: Blok): Desen | undefined => (b.desen ? desenler.get(b.desen) : undefined);

export const TRIBUN_ADI: Record<Tribun, string> = {
  maraton: "Maraton", fenerium: "Fenerium", kuzey: "Kuzey Kale Arkası", guney: "Güney Kale Arkası",
};
export const KAT_ADI: Record<Kat, string> = { alt: "Alt", loca2: "Loca 2", loca1: "Loca 1", ust: "Üst" };
export const blokAdi = (b: Blok) => `${TRIBUN_ADI[b.tribun]} ${KAT_ADI[b.kat]} ${b.harf}`.trim();
/** Menüde, bilette geçen adıyla. */
export const TRIBUN_SECENEGI: Record<Tribun, string> = { ...TRIBUN_ADI, kuzey: "Kuzey", guney: "Güney (Spor Toto)" };
/** Sayfa başlığındaki ad: "Maraton Alt E blok", "Maraton Loca 2". */
export const blokTanimi = (b: Blok) => blokAdi(b) + (locaMi(b) ? "" : " blok");
export function koltukAdi(b: Blok, s: Secim): string {
  if (!locaMi(b)) return `${blokAdi(b)}, sıra ${s.sira}, koltuk ${s.koltuk}`;
  const y = locaYeri(b, s);
  return `${blokAdi(b)}, no ${y.no}, sıra ${s.sira}, koltuk ${y.koltuk}`;
}
