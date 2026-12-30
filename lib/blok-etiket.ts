import { katKesiti, KESIT, TRIBUN } from "./halka.ts";
import { koltukKonumu, ortaKoltuk, sahaYonu } from "./koltuk.ts";
import type { Blok, Nokta, Tribun } from "./tipler.ts";

/**
 * `yon`: kamera bu yönün arkasında kalınca blok görünmez, etiketi gizlenir. Alt katta üst katın ön kenarından,
 * diğerlerinde koltukların eğiminden gelir. `ek`: yanındaki tribünle harfi karışan köşede tribün adı.
 */
export type BlokEtiketi = { id: string; ad: string; ek: string | null; yer: Nokta; yon: Nokta; ara: boolean };

const ARA_AD: Record<string, [string, number]> = { loca1: ["Loca 1", 12], loca2: ["Loca 2", -12], k1907: ["1907", 0] };
const KALE: Partial<Record<Tribun, string>> = { kuzey: "Kuzey", guney: "Güney" };
/** Üst katın altında kalan alt sıralar yukarıdan görünmez; harf görünen bölümün ortasına konur. */
const ustKesiti = (b: Blok) => katKesiti({ ...b, kat: "ust" });
const gorunur = (b: Blok, no: number) => (no - 1) * KESIT.alt.derinlik < ustKesiti(b).d;

/** Her blok için bir etiket. Üst katın altında kalan localar ve 1907, üst katın ön kenarında gösterilir. */
export function blokEtiketleri(bloklar: Blok[]): BlokEtiketi[] {
  return bloklar.map((b) => {
    const [nx, nz] = sahaYonu(b.siralar[0]);
    const ara = b.kat in ARA_AD;
    if (ara) {
      const [ad, x] = ARA_AD[b.kat];
      return { id: b.id, ad, ek: null, yer: [x, KESIT.ust.y, -nz * (TRIBUN.onZ + KESIT.ust.d - 0.6)], yon: [nx, 1, nz], ara };
    }
    const siralar = b.kat === "alt" ? b.siralar.filter((s) => gorunur(b, s.no)) : b.siralar;
    const [kesit, ust] = [katKesiti(b), ustKesiti(b)];
    const orta: Nokta = [0, 0, 0];
    let adet = 0;
    let d = 0;
    for (const s of siralar) {
      const p = koltukKonumu(s, ortaKoltuk(s));
      for (let i = 0; i < 3; i++) orta[i] += p[i] * s.adet;
      d += (kesit.d + (s.no - 1) * kesit.derinlik) * s.adet;
      adet += s.adet;
    }
    const yer: Nokta = [orta[0] / adet, orta[1] / adet + 0.8, orta[2] / adet];
    const [ic, yukari] = b.kat === "alt" ? [ust.y - yer[1], ust.d - d / adet] : [kesit.basamak, kesit.derinlik];
    const kose = b.kat === "alt" && "IP".includes(b.harf);
    return { id: b.id, ad: b.harf, ek: (kose && KALE[b.tribun]) || null, yer, yon: [nx * ic, yukari, nz * ic], ara };
  });
}
