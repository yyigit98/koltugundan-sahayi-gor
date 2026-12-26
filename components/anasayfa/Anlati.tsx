"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { SahneYukleyici } from "@/components/SahneYukleyici";
import { adresYaz } from "@/lib/adres";
import { SON_KOLTUK } from "@/lib/anlati";
import { useDepo } from "@/lib/depo";
import { blokBul, bloklar, koltukAdi } from "@/lib/veri";

const DURAKLAR: { ad: string; baslik: string; metin: string }[] = [
  { ad: "Kadıköy", baslik: "", metin: "" },
  { ad: "Çatı", baslik: "Çatı kalkıyor", metin: "Dev kirişlerin taşıdığı örtü bütün koltukların üstünü kapatır. Üzerinde Mustafa Kemal Atatürk yazar." },
  { ad: "Tribünler", baslik: `Dört tribün, ${bloklar.length} blok`, metin: "Uzun kenarlarda Maraton ve Fenerium, kale arkalarında Kuzey ve Güney. Biletindeki blok harfi burada bir yere denk gelir." },
  { ad: "Maraton", baslik: "Karşında Maraton", metin: "Üst katın koltukları tek tek FENERBAHÇE yazar. İki kat arasında localar uzanır." },
  { ad: "Saha", baslik: "105 × 68 metre", metin: "Tribünün büyüklüğü en iyi çimin üstünden anlaşılır." },
  { ad: "Koltuk", baslik: "Ve yerine oturdun", metin: `${koltukAdi(blokBul(SON_KOLTUK.blok)!, SON_KOLTUK)}. Aynısını stadyumdaki her koltuk için yapabilirsin.` },
];

const birincil = "inline-flex min-h-13 items-center justify-center rounded-xl bg-sari px-7 text-lg font-bold text-gece transition-colors hover:bg-[#ffdc4d] active:bg-[#f5c600]";
const ikincil = "inline-flex min-h-13 items-center justify-center rounded-xl border border-white/25 bg-gece/70 px-7 text-lg font-semibold transition-colors hover:border-white/60";

/** Sayfa kaydıkça stadyum açılır ve bir koltukta biter. Kamerayı sahne/AnlatiKamera.tsx yürütür. */
export function Anlati({ toplam }: { toplam: string }) {
  const hazir = useDepo((s) => s.hazir);
  const ayarla = useDepo((s) => s.ayarla);
  const [durak, setDurak] = useState(0);

  useEffect(() => {
    ayarla({ mod: "anlati", secim: null, nokta: null, ustunde: null, durbun: false, gece: true });
    return () => ayarla({ mod: "genel" });
  }, [ayarla]);
  useEffect(() => {
    // Safari "/#plan" gibi bir adreste yumuşak kaydırmayı sayfa yüklenirken yarıda keser.
    const [ilk] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    if (location.hash && ilk?.type === "navigate") document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
  }, []);
  useEffect(() => {
    // Ekranın ortasındaki durak etkindir.
    const izle = new IntersectionObserver((l) => l.forEach((e) => e.isIntersecting && setDurak(Number((e.target as HTMLElement).dataset.durak))), { rootMargin: "-50% 0px -50% 0px" });
    document.querySelectorAll("[data-durak]").forEach((e) => izle.observe(e));
    // Eski Safari için (globals.css): yazı yerinden biraz yükselince silinir, stadyumun üstünden geçmez.
    const yazi = new IntersectionObserver((l) => l.forEach((e) => e.target.toggleAttribute("data-gorunur", e.isIntersecting)), { rootMargin: "-75% 0px -25% 0px" });
    document.querySelectorAll(".adim-metni").forEach((e) => yazi.observe(e));
    return () => { izle.disconnect(); yazi.disconnect(); };
  }, []);

  return (
    <section aria-label="Stadyum turu" className="relative">
      <div className="sticky top-0 h-lvh overflow-hidden">
        {/* Sahne burada seyirliktir: kaydırmayı tutmasın. */}
        <div aria-hidden className={`pointer-events-none absolute inset-0 transition-opacity duration-1000 ${hazir ? "" : "opacity-0"}`}>
          <SahneYukleyici sessiz />
        </div>
        <div aria-hidden className="perde pointer-events-none absolute inset-0" />
        <div aria-hidden className="pointer-events-none absolute inset-0">
          {[["maraton", "Maraton"], ["fenerium", "Fenerium"], ["kuzey", "Kuzey"], ["guney", "Güney"]].map(([id, ad]) => (
            <span key={id} id={`ad-${id}`} className="absolute top-0 left-0 rounded-full bg-gece/75 px-3 py-1 text-sm font-semibold opacity-0 transition-opacity genis:text-base">{ad}</span>
          ))}
        </div>
        <nav aria-label="Tur durakları" className="absolute top-1/2 right-6 hidden -translate-y-1/2 rounded-2xl bg-gece/80 px-4 py-2 genis:block">
          <ol className="space-y-1">
            {DURAKLAR.map((d, i) => (
              <li key={d.ad}>
                <a href={`#durak-${i}`} aria-current={i === durak ? "step" : undefined} className="group flex min-h-9 items-center justify-end gap-3 text-sm font-semibold text-white/75 transition-colors hover:text-white aria-[current]:text-sari">
                  {d.ad}
                  <span className={`h-0.5 rounded-full bg-current transition-[width] duration-300 ${i === durak ? "w-9" : "w-4 group-hover:w-6"}`} />
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </div>

      <div className="relative z-1 -mt-[100lvh]">
        {DURAKLAR.map((d, i) => (
          <div key={d.ad} id={`durak-${i}`} data-durak={i} className="pointer-events-none flex h-[130lvh] -scroll-mt-16 flex-col px-5 genis:px-12">
            {i === 0 ? (
              <div className="flex h-svh flex-col justify-end pb-10 genis:justify-center genis:pt-16 genis:pb-0">
                <h1 className="genis-yazi max-w-[11ch] text-[clamp(2rem,12.2vw,2.75rem)] genis:text-[clamp(2.75rem,6.4vw,6.5rem)] leading-[0.95] font-extrabold">Koltuğundan <span className="text-sari">sahayı gör.</span></h1>
                <p className="mt-5 max-w-md text-lg leading-relaxed text-white/85 genis:text-xl">
                  Chobani Stadyumu&apos;nda bir yer seç, maçı oradan nasıl izleyeceğini 3B gör. {toplam} koltuğun hepsi burada.
                </p>
                <div className="pointer-events-auto mt-8 flex flex-wrap gap-3">
                  <a href="#plan" className={birincil}>Koltuğunu bul</a>
                  <Link href="/stadyum" className={ikincil}>Stadyumu gez</Link>
                </div>
              </div>
            ) : (
              <div className={`adim-metni flex h-svh flex-col justify-end pb-12 ${i < 2 ? "genis:justify-center genis:pb-0" : "genis:pb-20"}`}>
                <div className="max-w-xl">
                  <h2 className="genis-yazi text-4xl leading-[1.02] font-extrabold genis:text-6xl">{d.baslik}</h2>
                  <p className="mt-4 max-w-md text-lg leading-relaxed text-white/85">{d.metin}</p>
                  {i === DURAKLAR.length - 1 && <Link href={adresYaz(SON_KOLTUK, "koltuk")} className={`${birincil} pointer-events-auto mt-7`}>Çevrene bak</Link>}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
