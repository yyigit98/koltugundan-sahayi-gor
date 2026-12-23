import { create } from "zustand";
import type { Secim } from "./tipler.ts";

export type Mod = "genel" | "koltuk";

type Durum = {
  secim: Secim | null;
  mod: Mod;
  ledAcik: boolean;
  /** Genel görünümde çatı çizilsin mi; koltukta her zaman çizilir. */
  catiAcik: boolean;
  durbun: boolean;
  /** İmlecin altındaki koltuk; konum ve alan ölçüsü sahneye göre piksel. */
  ustunde: { secim: Secim; x: number; y: number; en: number; boy: number } | null;
  /** Sahne ilk kareyi çizdi. */
  hazir: boolean;
  /** Paylaşım kartı için o anki kareyi verir; sahne kurulunca atanır. */
  kareAl: (() => HTMLCanvasElement) | null;
  ayarla: (d: Partial<Omit<Durum, "ayarla">>) => void;
};

export const useDepo = create<Durum>((set) => ({
  secim: null, ustunde: null, mod: "genel", ledAcik: true, catiAcik: true, durbun: false, hazir: false, kareAl: null,
  ayarla: (d) => set(d),
}));
