"use client";
import { useDepo } from "@/lib/depo";
import { locaMi, locaYeri } from "@/lib/loca";
import { blokAdi, blokBul } from "@/lib/veri";

/** İmlecin altındaki koltuğun adı. Fareye özel kolaylık; aynı bilgi seçim menüsünde de var. */
export function Ipucu() {
  const u = useDepo((s) => s.ustunde);
  const blok = u && blokBul(u.secim.blok);
  if (!u || !blok) return null;
  const loca = locaMi(blok) ? locaYeri(blok, u.secim) : null;
  // Sağ kenarda sola, alt yarıda yukarı açılır; yakındaki koltuğu örtmez.
  const [sola, yukari] = [u.x > u.en - 220, u.y > u.boy / 2];
  return (
    <div
      aria-hidden data-ipucu
      className="pointer-events-none absolute top-0 left-0 z-10 rounded-lg bg-gece/90 px-3 py-2 whitespace-nowrap text-white shadow-lg"
      style={{ transform: `translate(${u.x}px, ${u.y}px) translate(${sola ? "calc(-100% - 14px)" : "16px"}, ${yukari ? "calc(-100% - 40px)" : "16px"})` }}
    >
      <p className="text-sm font-semibold text-sari">{blokAdi(blok)}{loca && ` · No ${loca.no}`}</p>
      <p className="text-lg leading-tight font-bold tabular-nums">Sıra {u.secim.sira} · Koltuk {loca ? loca.koltuk : u.secim.koltuk}</p>
      <p className="mt-0.5 text-xs text-white/75">Buradan görmek için tıkla</p>
    </div>
  );
}
