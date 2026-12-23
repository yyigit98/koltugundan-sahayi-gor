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
      className={`absolute top-0 left-0 rounded-md bg-white/75 px-2 py-0.5 text-sm font-semibold whitespace-nowrap opacity-0 transition-opacity hover:bg-white/80 min-[900px]:bg-transparent min-[900px]:text-xl min-[900px]:hover:bg-white/70 ${t === secili ? "text-gece underline decoration-sari decoration-4 underline-offset-4" : "text-gece/80"}`}
    >
      {AD[t]}
    </button>
  ));
}
