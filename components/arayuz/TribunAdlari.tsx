"use client";
import type { Tribun } from "@/lib/tipler";

const AD: Record<Tribun, string> = { maraton: "Maraton", fenerium: "Fenerium", kuzey: "Kuzey", guney: "Güney" };

/**
 * Genel görünümde stadyumun çevresindeki tribün adları. Yerlerini sahne her karede yazar
 * (sahne/AdYerleri.ts). Klavye ve ekran okuyucu aynı seçimi menüden yapar.
 */
export function TribunAdlari({ secili, sec }: { secili: Tribun | null; sec: (t: Tribun) => void }) {
  return (Object.keys(AD) as Tribun[]).map((t) => (
    <button
      key={t} id={`ad-${t}`} aria-hidden tabIndex={-1} onClick={() => sec(t)}
      className={`absolute top-0 left-0 rounded-full px-3 py-1 text-sm font-semibold whitespace-nowrap opacity-0 transition-opacity genis:text-base ${t === secili ? "bg-sari text-gece" : "bg-gece/75 text-white hover:bg-yuzey-2"}`}
    >
      {AD[t]}
    </button>
  ));
}
