import { adresYaz } from "./adres";
import { type Mod, useDepo } from "./depo";
import type { Secim } from "./tipler";

/**
 * Seçimin tek giriş noktası: durumu ve adres çubuğunu birlikte günceller.
 * Aynı blokta sıra/koltuk değiştirmek geçmişi doldurmaz; blok ve görünüm değişimi geri alınabilir.
 */
export function git(secim: Secim | null, mod: Mod) {
  const d = useDepo.getState();
  const yeniAdim = d.mod !== mod || d.secim?.blok !== secim?.blok;
  d.ayarla({ secim, mod, ustunde: null, durbun: mod === "koltuk" && d.durbun });
  const adres = adresYaz(secim, mod);
  if (adres === location.pathname + location.search) return;
  if (yeniAdim) history.pushState(null, "", adres);
  else history.replaceState(null, "", adres);
}
