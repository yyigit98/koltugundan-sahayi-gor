"use client";
import { SAHA } from "@/lib/halka";
import { koltukKonumu, siraBul } from "@/lib/koltuk";
import { locaMi, locaYeri } from "@/lib/loca";
import type { Blok, Secim } from "@/lib/tipler";
import { KAT_ADI, TRIBUN_ADI } from "@/lib/veri";

/**
 * Oturulan yerin plakası: tribündeki sarı numara levhalarının büyüğü. Yanındaki plan nerede
 * oturulduğunu, ışık konisi de o an nereye bakıldığını gösterir; koniyi sahne her karede döndürür.
 */
export function Plaka({ blok, secim }: { blok: Blok; secim: Secim }) {
  const loca = locaMi(blok) ? locaYeri(blok, secim) : null;
  const [x, , z] = koltukKonumu(siraBul(blok, secim.sira)!, secim.koltuk);
  const gozler: [string, string | number][] = [
    loca ? ["Loca", loca.no] : ["Blok", blok.harf],
    ["Sıra", secim.sira],
    ["Koltuk", loca ? loca.koltuk : secim.koltuk],
  ];
  return (
    <div aria-hidden data-plaka className="plaka pointer-events-none absolute top-3 left-3 flex items-stretch overflow-hidden rounded-lg bg-sari text-gece shadow-lg">
      <div className="px-3 pt-2 pb-2.5">
        <p className="flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap">
          <span className="size-1.5 rounded-full bg-gece/35" />
          {TRIBUN_ADI[blok.tribun]} {KAT_ADI[blok.kat]}
        </p>
        <dl className="mt-1 flex gap-3">
          {gozler.map(([ad, deger]) => (
            <div key={ad}>
              <dd className="text-2xl leading-none font-extrabold tabular-nums min-[900px]:text-4xl">{deger}</dd>
              <dt className="mt-0.5 text-xs">{ad}</dt>
            </div>
          ))}
        </dl>
      </div>
      <svg viewBox="-112 -94 224 188" className="hidden w-28 bg-gece min-[900px]:block">
        <rect x={-98} y={-80} width={196} height={160} rx={34} fill="none" stroke="#fff" strokeOpacity={0.3} strokeWidth={3} />
        <rect x={-SAHA.boy / 2} y={-SAHA.en / 2} width={SAHA.boy} height={SAHA.en} fill="#4b9a46" />
        <path d={`M0 ${-SAHA.en / 2}V${SAHA.en / 2}`} stroke="#fff" strokeOpacity={0.6} strokeWidth={2} />
        <g transform={`translate(${-x} ${-z})`}>
          <path id="bakis" d="M0 0L-44 -96A106 106 0 0 1 44 -96Z" fill="#ffd21f" fillOpacity={0.42} />
          <circle r={8} fill="#ffd21f" stroke="#fff" strokeWidth={3} />
        </g>
      </svg>
    </div>
  );
}
