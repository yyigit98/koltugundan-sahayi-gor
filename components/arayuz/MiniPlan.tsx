"use client";
import { memo } from "react";
import { SAHA } from "@/lib/halka";
import { blokAdi, bloklar } from "@/lib/veri";
import { blokYuzeyleri } from "@/lib/yapi";

function cevre(y: ReturnType<typeof blokYuzeyleri>) {
  if (y.length === 1) return y[0];
  const [[a, b, c, d], [e, f, g, h]] = y;
  return [a, b, c, f, g, h, e, d];
}

// Açılıştaki kamerayla aynı yön: Maraton üstte, Fenerium altta.
const cokgenler = bloklar.map((b) => ({
  id: b.id, ad: blokAdi(b), ust: b.kat === "ust", loca: b.kat !== "alt" && b.kat !== "ust",
  // İki parçalı blokta: birinci parçanın önü, sonra ikinci parçanın çevresi tek çokgen olur.
  nokta: cevre(blokYuzeyleri(b)).map(([x, , z]) => `${(-x).toFixed(1)},${(-z).toFixed(1)}`).join(" "),
}));

/** Fare ve dokunma için kısayol; klavye ve ekran okuyucu aynı işi seçim kutularıyla yapar. */
export const MiniPlan = memo(function MiniPlan({ secili, sec }: { secili: string; sec: (id: string) => void }) {
  return (
    <svg viewBox="-103 -85 206 170" className="w-full" aria-hidden>
      <rect x={-SAHA.boy / 2} y={-SAHA.en / 2} width={SAHA.boy} height={SAHA.en} rx={1} fill="#4b9a46" />
      <path d={`M0 ${-SAHA.en / 2}V${SAHA.en / 2}`} stroke="#fff" strokeOpacity={0.7} />
      <circle r={9.15} fill="none" stroke="#fff" strokeOpacity={0.7} />
      {/* Loca üst tribünün altında kalır; yalnızca seçiliyken üstte görünür. */}
      {cokgenler.filter((c) => !c.loca || c.id === secili).sort((a, b) => Number(a.loca) - Number(b.loca)).map((c) => (
        <polygon
          key={c.id} points={c.nokta} onClick={() => sec(c.id)} data-blok={c.id}
          className={`cursor-pointer stroke-white stroke-[1.2] [stroke-linejoin:round] transition-colors ${
            c.id === secili ? "fill-sari" : c.ust ? "fill-lacivert hover:fill-[#2c55b8]" : "fill-[#3f5f9e] hover:fill-[#2c55b8]"
          }`}
        >
          <title>{c.ad}</title>
        </polygon>
      ))}
      <text y={-25} textAnchor="middle" className="fill-white text-[7px] font-bold">Maraton</text>
      <text y={29} textAnchor="middle" className="fill-white text-[7px] font-bold">Fenerium</text>
    </svg>
  );
});
