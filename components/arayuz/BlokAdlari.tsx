"use client";
import { memo } from "react";
import { blokEtiketleri } from "@/lib/blok-etiket";
import { useDepo } from "@/lib/depo";
import { bloklar } from "@/lib/veri";

const etiketler = blokEtiketleri(bloklar);

/**
 * Yaklaşınca blokların üstünde beliren harfler. Yerlerini sahne her karede yazar (sahne/AdYerleri.ts).
 * Tıklama harfin altındaki koltuğa gider; yalnızca yukarıdan görünmeyen loca ve 1907 buradan seçilir.
 */
export const BlokAdlari = memo(function BlokAdlari({ secili, sec }: { secili: string | null; sec: (id: string) => void }) {
  const acik = useDepo((s) => s.bloklar);
  return (
    <div aria-hidden data-blok-adlari={acik} className={`pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-300 ${acik ? "" : "invisible opacity-0"}`}>
      {etiketler.map((e) => {
        const sinif = `blok-adi ${e.id === secili ? "secili" : ""}`;
        return e.ara
          ? <button key={e.id} id={`blok-${e.id}`} tabIndex={-1} onClick={() => sec(e.id)} className={`${sinif} ara`}>{e.ad}</button>
          : <span key={e.id} id={`blok-${e.id}`} className={sinif}>{e.ek && <small>{e.ek} </small>}{e.ad}</span>;
      })}
    </div>
  );
});
