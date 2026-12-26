import { create } from "zustand";
import type { Secim } from "./tipler.ts";

/** `cephe`: sokaktan, `nokta` kimlikli yerden 360 derece bakış. `anlati`: ana sayfa, kamerayı kaydırma yürütür. */
export type Mod = "genel" | "koltuk" | "cephe" | "anlati";

type Durum = {
  secim: Secim | null;
  mod: Mod;
  nokta: string | null;
  ledAcik: boolean;
  /** Genel görünümde çatı çizilsin mi; koltukta her zaman çizilir. */
  catiAcik: boolean;
  /** Blok görünümü: genel görünümde yaklaşınca çatı kalkar, blok harfleri çıkar. */
  bloklar: boolean;
  /** Artınca kamera `bloklar`ın gösterdiği görünüme uçar. */
  ucus: number;
  durbun: boolean;
  /** Işıklar açık, gökyüzü karanlık. */
  gece: boolean;
  /** İmlecin altındaki koltuk; konum ve alan ölçüsü sahneye göre piksel. */
  ustunde: { secim: Secim; x: number; y: number; en: number; boy: number } | null;
  /** Sahne ilk kareyi çizdi. */
  hazir: boolean;
  /** Paylaşım kartı için o anki kareyi verir; sahne kurulunca atanır. */
  kareAl: (() => HTMLCanvasElement) | null;
  ayarla: (d: Partial<Omit<Durum, "ayarla">>) => void;
};

export const useDepo = create<Durum>((set) => ({
  secim: null, ustunde: null, mod: "genel", nokta: null, ledAcik: true, catiAcik: true, bloklar: false, ucus: 0, durbun: false, gece: true, hazir: false, kareAl: null,
  ayarla: (d) => set(d),
}));
