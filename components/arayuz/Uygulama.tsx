"use client";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { SahneYukleyici } from "@/components/SahneYukleyici";
import { adresOku } from "@/lib/adres";
import { DIS_NOKTALAR, disNokta } from "@/lib/noktalar";
import { useDepo } from "@/lib/depo";
import { git } from "@/lib/gezinme";
import { blokAdedi, manzaraOlcusu, varsayilanSecim } from "@/lib/koltuk";
import { grupYeri } from "@/lib/loca";
import type { Secim } from "@/lib/tipler";
import { blokAdi, blokBul, blokTanimi, koltukAdi } from "@/lib/veri";
import { BlokAdlari } from "./BlokAdlari";
import { Ipucu } from "./Ipucu";
import { MiniPlan } from "./MiniPlan";
import { Plaka } from "./Plaka";
import { secimAlanlari, Simge, tribunKat } from "./SecimAlanlari";
import { TribunAdlari } from "./TribunAdlari";

const ILK_BLOK = "fenerium-ust-e";
const SITE = "Koltuğundan sahayı gör";

/** globals.css içindeki `genis` ve `yatay` ile aynı sınırlar. */
const ekranOku = () =>
  matchMedia("(min-width: 900px) and (min-height: 501px)").matches ? "genis" : matchMedia("(max-height: 500px) and (orientation: landscape)").matches ? "yatay" : "dik";
const ekranAbone = (f: () => void) => {
  addEventListener("resize", f);
  return () => removeEventListener("resize", f);
};

// Bağlantılar düz <a>: bu sayfa JavaScript bütçesinin sınırında, next/link 3 KB ekler.
/* eslint-disable @next/next/no-html-link-for-pages */
export function Uygulama({ baslangicBlok }: { baslangicBlok?: string }) {
  const { secim: depoSecimi, mod, nokta: noktaId, ledAcik, catiAcik, bloklar: blokta, ucus, gece, durbun, hazir, ayarla } = useDepo();
  const [hata, setHata] = useState<string | null>(null);
  const [acik, setAcik] = useState(false);
  const [bildirim, setBildirim] = useState("");
  const ekran = useSyncExternalStore(ekranAbone, ekranOku, () => "genis");
  const genis = ekran === "genis";
  // Sahneye bir kez dokunan hareketi öğrenmiştir; ipucu manzaranın önünden çekilir.
  const [denendi, setDenendi] = useState({ genel: false, koltuk: false, cephe: false, anlati: false });

  // Adres çubuğu → durum: ilk açılış ve geri/ileri tuşları.
  useEffect(() => {
    const oku = () => {
      const r = adresOku(location.pathname, location.search, blokBul);
      ayarla({ secim: r.secim, mod: r.mod, nokta: r.nokta ?? null, durbun: false });
      setHata(r.hata);
      // Telefonda uyarı kapalı sayfanın içinde kalmasın.
      if (r.hata) setAcik(true);
    };
    oku();
    addEventListener("popstate", oku);
    return () => removeEventListener("popstate", oku);
  }, [ayarla]);

  const secim = useMemo<Secim>(
    () => depoSecimi ?? varsayilanSecim(blokBul(baslangicBlok ?? ILK_BLOK)!),
    [depoSecimi, baslangicBlok],
  );
  const blok = blokBul(secim.blok)!;
  const koltukta = mod === "koltuk";
  const nokta = disNokta(noktaId);
  const olcu = manzaraOlcusu(blok, secim);
  const ad = blokAdi(blok);
  const tamAd = koltukAdi(blok, secim);
  const manzara = `${blokTanimi(blok)} manzarası`;
  const loca = grupYeri(blok, secim);
  const baslikBlok = depoSecimi || baslangicBlok ? manzara : SITE;

  useEffect(() => {
    if (!depoSecimi && !nokta) return;
    const baslik = `${nokta ? `${nokta.ad}, dış cephe` : koltukta ? tamAd : manzara} | ${SITE}`;
    const yaz = () => { if (document.title !== baslik) document.title = baslik; };
    yaz();
    // Next, sayfanın kendi başlığını sonradan geri yazabiliyor.
    const izle = new MutationObserver(yaz);
    izle.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => izle.disconnect();
  }, [depoSecimi, nokta, koltukta, tamAd, manzara]);

  useEffect(() => {
    if (!bildirim) return;
    const z = setTimeout(() => setBildirim(""), 3500);
    return () => clearTimeout(z);
  }, [bildirim]);

  const sec = useCallback((s: Secim, m = useDepo.getState().mod) => {
    setHata(null);
    // Sokaktayken yapılan seçim stadyuma döndürür.
    git(s, m === "cephe" ? "genel" : m);
  }, []);
  const blokSec = useCallback((id: string) => {
    const b = blokBul(id);
    if (b) sec(varsayilanSecim(b));
  }, [sec]);
  const sayacDisarida = ekran === "yatay" || (ekran === "dik" && koltukta);
  const { alanlar, sayaclar } = secimAlanlari(secim, sec);

  const paylas = async () => {
    git(depoSecimi ?? (nokta ? null : secim), mod, noktaId);
    const veri = { title: nokta?.ad ?? tamAd, url: location.href };
    try {
      if (matchMedia("(pointer: coarse)").matches && navigator.share) await navigator.share(veri);
      else {
        await navigator.clipboard.writeText(veri.url);
        setBildirim("Bağlantı kopyalandı");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setBildirim("Kopyalanamadı. Bağlantıyı adres çubuğundan alabilirsin.");
    }
  };

  const ikincil = "flex min-h-11 min-w-15 flex-col items-center justify-center gap-0.5 rounded-xl px-2 text-xs genis:flex-row genis:gap-2 genis:text-[0.9375rem] font-semibold whitespace-nowrap text-white transition-colors hover:bg-white/8 disabled:opacity-40";
  const ustDugme = "min-h-11 min-w-11 rounded-full border border-white/15 bg-gece/85 px-3 text-sm font-semibold text-white transition-colors hover:bg-yuzey-2 aria-pressed:border-sari aria-pressed:bg-sari aria-pressed:text-gece genis:px-4 genis:text-base";

  return (
    <main className="uygulama" data-mod={mod}>
      <header className="px-4 py-3 [grid-area:baslik] genis:px-6 genis:pt-5 genis:pb-4">
        <a href="/" className="mb-1 inline-flex min-h-6 items-center gap-1 text-sm font-semibold text-soluk transition-colors hover:text-sari genis:mb-5 genis:min-h-11"><Simge d="M15 6l-6 6 6 6" />Ana sayfa</a>
        <h1 className="genis-yazi text-lg leading-tight font-extrabold genis:text-[1.75rem] genis:leading-[1.08]">{baslikBlok}</h1>
        <p className="mt-2 hidden text-soluk genis:block">Bir koltuk seç, sahayı oradan gör.</p>
      </header>

      <section aria-label="3B stadyum" className="relative min-h-0 overflow-hidden bg-zemin [grid-area:sahne]"
        onPointerDown={(e) => { if ((e.target as Element).tagName === "CANVAS" && !denendi[mod]) setDenendi({ ...denendi, [mod]: true }); }}
      >
        <SahneYukleyici />
        <Ipucu />
        {hazir && (
          <>
            {koltukta ? <Plaka blok={blok} secim={secim} /> : nokta ? (
              <div data-nokta className="pointer-events-none absolute top-3 left-3 rounded-lg bg-sari px-3 py-2 text-gece shadow-lg">
                <p className="text-xs font-semibold">{nokta.yer}</p>
                <p className="text-lg leading-tight font-extrabold genis:text-2xl">{nokta.ad}</p>
              </div>
            ) : (
              <>
                <BlokAdlari secili={depoSecimi ? blok.id : null} sec={blokSec} />
                <TribunAdlari secili={depoSecimi ? blok.tribun : null} sec={(t) => sec(tribunKat(blok, t, blok.kat))} />
              </>
            )}
            <div className="absolute top-3 right-3 flex max-w-[calc(100%-1.5rem)] flex-wrap justify-end gap-1.5 genis:gap-2">
              {mod === "genel" && (
                <button className={ustDugme} aria-pressed={blokta} onClick={() => ayarla({ bloklar: !blokta, ucus: ucus + 1 })}>Bloklar</button>
              )}
              {koltukta && (
                <button className={ustDugme} aria-pressed={durbun} onClick={() => ayarla({ durbun: !durbun })}>Dürbün</button>
              )}
              {mod === "genel" && !blokta && (
                <button className={ustDugme} aria-pressed={catiAcik} onClick={() => ayarla({ catiAcik: !catiAcik })}>Çatı</button>
              )}
              {!nokta && <button className={ustDugme} aria-pressed={ledAcik} onClick={() => ayarla({ ledAcik: !ledAcik })}>LED</button>}
              {!koltukta && (
                <button className={ustDugme} aria-pressed={!!nokta} onClick={() => (nokta ? git(depoSecimi, "genel") : git(depoSecimi, "cephe", DIS_NOKTALAR[0].id))}>Dış cephe</button>
              )}
              <button className={`${ustDugme} grid place-items-center px-0! genis:px-0!`} aria-label={gece ? "Gündüz ışığına geç" : "Gece ışığına geç"} title={gece ? "Gündüz" : "Gece"} onClick={() => ayarla({ gece: !gece })}>
                <Simge d={gece ? "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5" : "M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5"} />
              </button>
            </div>
            {nokta && (
              <nav aria-label="Dış cephe noktaları" className="absolute inset-x-0 bottom-7 flex gap-2 overflow-x-auto px-3 py-1 [scrollbar-width:none] genis:justify-center-safe">
                {DIS_NOKTALAR.map((n) => (
                  <button key={n.id} className={`${ustDugme} shrink-0 whitespace-nowrap genis:px-3! genis:text-sm!`} aria-pressed={n.id === nokta.id} onClick={() => git(depoSecimi, "cephe", n.id)}>{n.ad}</button>
                ))}
              </nav>
            )}
            {!(denendi[mod] && (!koltukta || blok.dogrulandi)) && <p className={`pointer-events-none absolute left-3 max-w-[calc(100%-1.5rem)] rounded-md bg-gece/80 px-3 py-1.5 text-sm text-white ${nokta ? "bottom-22" : koltukta ? "bottom-3" : "bottom-8 genis:bottom-3"}`}>
              {nokta ? "Çevreye bakmak için sürükle" : koltukta ? (
                <>
                  {!denendi.koltuk && <>Çevreye bakmak için sürükle{!blok.dogrulandi && " · "}</>}
                  {!blok.dogrulandi && "Yaklaşık manzara"}
                </>
              ) : (
                <>
                  <span className="pointer-coarse:hidden">Döndürmek için sürükle, yakınlaşmak için tekerleği çevir</span>
                  <span className="hidden pointer-coarse:inline">Tek parmakla döndür, iki parmakla yakınlaş</span>
                </>
              )}
            </p>}
            {!koltukta && (
              <a href="https://www.openstreetmap.org/copyright" tabIndex={-1} className="absolute right-2 bottom-1 rounded bg-gece/70 px-1.5 text-xs text-white/80 hover:underline">
                © OpenStreetMap
              </a>
            )}
          </>
        )}
        {/* Telefonda açık menünün dışına dokunmak menüyü kapatır, koltuk seçmez. */}
        {acik && <button aria-hidden tabIndex={-1} className="absolute inset-0 z-10 bg-gece/25 genis:hidden" onClick={() => setAcik(false)} />}
      </section>

      <aside aria-label="Koltuk seçimi" className="relative z-10 flex min-h-0 flex-col bg-zemin [grid-area:panel]">
        <button
          className="flex min-h-12 items-center justify-between gap-3 border-t border-cizgi bg-yuzey px-4 text-left font-bold text-white genis:hidden"
          aria-expanded={acik} aria-controls="secim-govde" onClick={() => setAcik(!acik)}
        >
          <span className="truncate">{!sayacDisarida ? tamAd : loca ? `${ad}, no ${loca.no}` : ad}</span>
          <span className="shrink-0 text-sari">{acik ? "Kapat" : "Değiştir"}</span>
        </button>

        <div id="secim-govde" className="govde bg-zemin" data-acik={acik}>
          <div className="space-y-4 p-4 genis:px-6">
            {hata && <p role="alert" className="rounded-xl bg-sari px-4 py-3 font-medium text-gece">{hata}</p>}
            <div className="grid grid-cols-2 gap-2">
              {alanlar}
              {!sayacDisarida && sayaclar}
            </div>
            <div className="rounded-2xl bg-yuzey p-3">
              <MiniPlan secili={blok.id} sec={blokSec} />
              <dl className="mt-2 grid grid-cols-[1.5fr_1fr] gap-2 border-t border-cizgi px-1 pt-3">
                {[["Saha merkezine uzaklık", olcu.uzaklik], ["Göz hizası", olcu.yukseklik]].map(([k, v]) => (
                  <div key={k} className="flex flex-col-reverse">
                    <dt className="text-sm text-soluk">{k}</dt>
                    <dd className="text-xl leading-tight font-bold tabular-nums">≈ {Math.round(Number(v))} m</dd>
                  </div>
                ))}
              </dl>
            </div>
            <p className="text-sm leading-relaxed text-soluk">
              {ad} {loca ? `katında ${loca.grup.adet} ${loca.grup.etiket.toLocaleLowerCase("tr")}` : `blokta ${blok.siralar.length} sıra`}, {blokAdedi(blok)} koltuk var.
              {!blok.dogrulandi && " Sayılar yaklaşık. Sıra 1 sahaya en yakın sıradır; numaralar biletindekiyle birebir eşleşmeyebilir."}
            </p>
            <p className="text-sm text-soluk">
              Resmî site değildir. <a href="/kaynaklar" className="font-semibold text-white underline underline-offset-2">Kaynaklar ve notlar</a>
            </p>
          </div>
        </div>

        {/* Telefonda sıra ve koltuk, manzara görünürken buradan değişir. */}
        {sayacDisarida && <div className="grid grid-cols-2 gap-2 px-3 py-2 yatay:grid-cols-1">{sayaclar}</div>}
        <div className="grid grid-cols-[1fr_auto_auto] gap-x-2 gap-y-1 border-t border-cizgi bg-zemin p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] yatay:mt-auto yatay:grid-cols-2 yatay:py-2 genis:grid-cols-2 genis:px-6 genis:pt-4 genis:pb-3">
          <button
            className="min-h-13 rounded-xl bg-sari px-3 text-lg text-gece yatay:col-span-2 yatay:min-h-11 genis:col-span-2 font-bold transition-colors hover:bg-[#ffdc4d] active:bg-[#f5c600]"
            onClick={() => { setAcik(false); sec(secim, koltukta ? "genel" : "koltuk"); }}
          >
            {!koltukta ? "Bu koltuktan gör" : genis ? "Stadyumun tamamına dön" : "Stadyuma dön"}
          </button>
          <button className={ikincil} onClick={paylas}><Simge d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7l1-1" />{genis ? "Bağlantıyı paylaş" : "Paylaş"}</button>
          <button
            className={ikincil} disabled={!hazir}
            onClick={async () => (await import("@/lib/kart")).kartIndir(
              nokta?.ad ?? tamAd, nokta ? `${nokta.yer} · Yaklaşık dış cephe` : `Yaklaşık manzara · Saha merkezine ${Math.round(olcu.uzaklik)} m`,
              nokta ? `${nokta.id}.png` : `${secim.blok}-${secim.sira}-${secim.koltuk}.png`,
            )}
          >
            <Simge d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 20h14" />{genis ? "Görseli indir" : "Görsel"}
          </button>
        </div>
      </aside>

      <p aria-live="polite" className={bildirim ? "fixed top-4 left-1/2 z-20 -translate-x-1/2 rounded-full bg-sari px-5 py-2.5 font-semibold text-gece shadow-xl" : "sr-only"}>
        {bildirim || (koltukta && hazir ? `${tamAd} koltuğundan saha görünüyor` : "")}
      </p>
    </main>
  );
}
