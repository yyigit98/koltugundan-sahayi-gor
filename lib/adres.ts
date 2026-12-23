import { disNokta } from "./noktalar.ts";
import type { Mod } from "./depo.ts";
import { koltukVar, siraBul, varsayilanSecim } from "./koltuk.ts";
import type { Blok, Secim } from "./tipler.ts";

export function adresYaz(secim: Secim | null, mod: Mod, nokta: string | null = null): string {
  if (mod === "cephe") return `/stadyum?nokta=${nokta}`;
  if (!secim) return "/stadyum";
  const yol = `/stadyum/${secim.blok}`;
  return mod === "koltuk" ? `${yol}?sira=${secim.sira}&koltuk=${secim.koltuk}` : yol;
}

export type AdresSonucu = { secim: Secim | null; mod: Mod; nokta?: string; hata: string | null };

/** Adresi seçime çevirir. Olmayan sıra veya koltukta bloğa döner ve nedenini söyler. */
export function adresOku(yol: string, sorgu: string, blokBul: (id: string) => Blok | undefined): AdresSonucu {
  const id = yol.match(/^\/stadyum\/([^/]+)\/?$/)?.[1];
  const nokta = !id && disNokta(new URLSearchParams(sorgu).get("nokta"));
  if (nokta) return { secim: null, mod: "cephe", nokta: nokta.id, hata: null };
  if (!id) return { secim: null, mod: "genel", hata: null };
  const blok = blokBul(id);
  if (!blok) return { secim: null, mod: "genel", hata: "Bağlantıdaki blok bulunamadı. Listeden bir blok seç." };
  const q = new URLSearchParams(sorgu);
  if (!q.has("sira") && !q.has("koltuk")) return { secim: varsayilanSecim(blok), mod: "genel", hata: null };
  const sira = siraBul(blok, Number(q.get("sira")));
  if (!sira) {
    const son = blok.siralar[blok.siralar.length - 1].no;
    return { secim: varsayilanSecim(blok), mod: "genel", hata: `Bu blokta öyle bir sıra yok. Sıralar ${blok.siralar[0].no}-${son} arasında.` };
  }
  const koltuk = Number(q.get("koltuk"));
  if (!koltukVar(sira, koltuk)) {
    return {
      secim: { ...varsayilanSecim(blok), sira: sira.no, koltuk: sira.ilkKoltuk }, mod: "genel",
      hata: `${sira.no}. sırada öyle bir koltuk yok. Koltuklar ${sira.ilkKoltuk}-${sira.ilkKoltuk + sira.adet - 1} arasında.`,
    };
  }
  return { secim: { blok: id, sira: sira.no, koltuk }, mod: "koltuk", hata: null };
}
