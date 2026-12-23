"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { SahneYukleyici } from "@/components/SahneYukleyici";
import { adresOku } from "@/lib/adres";
import { DIS_NOKTALAR, disNokta } from "@/lib/noktalar";
import { useDepo } from "@/lib/depo";
import { git } from "@/lib/gezinme";
import { blokAdedi, manzaraOlcusu, sinirla, siraBul, varsayilanSecim } from "@/lib/koltuk";
import { grupYeri } from "@/lib/loca";
import type { Kat, Secim, Tribun } from "@/lib/tipler";
import { blokAdi, blokBul, bloklar, blokTanimi, KAT_ADI, koltukAdi, TRIBUN_SECENEGI } from "@/lib/veri";
import { Ipucu } from "./Ipucu";
import { MiniPlan } from "./MiniPlan";
import { Plaka } from "./Plaka";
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

type Secenek = [string | number, string];

/** Tarayıcının kendi seçim kutusu; destekleyen tarayıcıda açılan liste de siteye uyar (globals.css). */
function Secici({ ad, deger, secenekler, degis, izgara }: {
  ad: string; deger: string | number; secenekler: Secenek[]; degis: (v: string) => void; izgara?: boolean;
}) {
  return (
    <label className="alan">
      <span className="alan-ad" aria-hidden>{ad}</span>
      <select aria-label={ad} className={`secici ${izgara ? "izgara" : ""}`} value={deger} onChange={(e) => degis(e.target.value)}>
        {secenekler.map(([v, m]) => <option key={v} value={v}>{m}</option>)}
      </select>
    </label>
  );
}

/** Ortasına basınca liste açılır, yanlarındaki düğmeler birer birer ilerletir. */
function Sayac({ ad, deger, secenekler, degis, eksi, arti, eksiAd, artiAd }: {
  ad: string; deger: number; secenekler: Secenek[]; degis: (v: string) => void;
  eksi: (() => void) | null; arti: (() => void) | null; eksiAd: string; artiAd: string;
}) {
  return (
    <div className="alan sayac">
      <button className="adim" aria-label={eksiAd} disabled={!eksi} onClick={eksi ?? undefined}><Simge d="M5 12h14" /></button>
      <label className="relative min-w-0 flex-1">
        <span className="alan-ad" aria-hidden>{ad}</span>
        <select aria-label={ad} className="secici izgara" value={deger} onChange={(e) => degis(e.target.value)}>
          {secenekler.map(([v, m]) => <option key={v} value={v}>{m}</option>)}
        </select>
      </label>
      <button className="adim" aria-label={artiAd} disabled={!arti} onClick={arti ?? undefined}><Simge d="M5 12h14M12 5v14" /></button>
    </div>
  );
}

function Simge({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

export function Uygulama({ baslangicBlok }: { baslangicBlok?: string }) {
  const { secim: depoSecimi, mod, nokta: noktaId, ledAcik, catiAcik, durbun, hazir, ayarla } = useDepo();
  const [hata, setHata] = useState<string | null>(null);
  const [acik, setAcik] = useState(false);
  const [bildirim, setBildirim] = useState("");
  const ekran = useSyncExternalStore(ekranAbone, ekranOku, () => "genis");
  const genis = ekran === "genis";
  // Sahneye bir kez dokunan hareketi öğrenmiştir; ipucu manzaranın önünden çekilir.
  const [denendi, setDenendi] = useState({ genel: false, koltuk: false, cephe: false });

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
  const sira = siraBul(blok, secim.sira)!;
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
  const tribunKatSec = (t: Tribun, k: Kat) => {
    // Kale arkalarında loca yok; locadan oraya geçilince alt kata inilir.
    const kat = bloklar.some((b) => b.tribun === t && b.kat === k) ? k : "alt";
    const adaylar = bloklar.filter((b) => b.tribun === t && b.kat === kat);
    blokSec((adaylar.find((b) => b.harf === blok.harf) ?? adaylar[0]).id);
  };

  const siralar = blok.siralar;
  const siraNo = siralar.indexOf(sira);
  const siraGit = (i: number) => (siralar[i] ? () => sec(sinirla(blok, siralar[i].no, secim.koltuk)) : null);
  const koltukGit = (k: number) =>
    k >= sira.ilkKoltuk && k < sira.ilkKoltuk + sira.adet ? () => sec({ ...secim, koltuk: k }) : null;

  const sayacDisarida = ekran === "yatay" || (ekran === "dik" && koltukta);
  const sayaclar = (
    <>
      <Sayac
        ad="Sıra" deger={secim.sira} degis={(v) => sec(sinirla(blok, Number(v), secim.koltuk))}
        secenekler={siralar.map((s) => [s.no, String(s.no)])}
        eksiAd="Öndeki sıra" artiAd="Arkadaki sıra" eksi={siraGit(siraNo - 1)} arti={siraGit(siraNo + 1)}
      />
      <Sayac
        ad="Koltuk" deger={secim.koltuk} degis={(v) => sec({ ...secim, koltuk: Number(v) })}
        secenekler={loca
          ? Array.from({ length: loca.grup.koltuk }, (_, i) => [secim.koltuk - loca.koltuk + 1 + i, String(i + 1)])
          : Array.from({ length: sira.adet }, (_, i) => [sira.ilkKoltuk + i, String(sira.ilkKoltuk + i)])}
        eksiAd="Önceki koltuk" artiAd="Sonraki koltuk" eksi={koltukGit(secim.koltuk - 1)} arti={koltukGit(secim.koltuk + 1)}
      />
    </>
  );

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

  const ikincil = "flex min-h-11 min-w-15 flex-col items-center justify-center gap-0.5 rounded-xl px-2 text-xs genis:flex-row genis:gap-2 genis:text-[0.9375rem] font-semibold whitespace-nowrap text-lacivert transition-colors hover:bg-lacivert/8 disabled:opacity-40";
  const ustDugme = "min-h-11 rounded-lg bg-white/95 px-4 font-semibold shadow-sm hover:bg-white aria-pressed:bg-lacivert aria-pressed:text-white";

  return (
    <main className="uygulama" data-mod={mod}>
      <header className="px-4 py-3 [grid-area:baslik] genis:px-6 genis:pt-7 genis:pb-4">
        <h1 className="text-xl leading-tight font-extrabold tracking-tight genis:text-[2rem] genis:leading-[1.05]">{baslikBlok}</h1>
        <p className="mt-2 hidden text-soluk genis:block">Bir koltuk seç, sahayı oradan gör.</p>
      </header>

      <section aria-label="3B stadyum" className="relative min-h-0 overflow-hidden bg-[#c3d3e4] [grid-area:sahne]"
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
            ) : <TribunAdlari secili={depoSecimi ? blok.tribun : null} sec={(t) => tribunKatSec(t, blok.kat)} />}
            <div className="absolute top-3 right-3 flex gap-2">
              {koltukta && (
                <button className={ustDugme} aria-pressed={durbun} onClick={() => ayarla({ durbun: !durbun })}>Dürbün</button>
              )}
              {mod === "genel" && (
                <button className={ustDugme} aria-pressed={catiAcik} onClick={() => ayarla({ catiAcik: !catiAcik })}>Çatı</button>
              )}
              {!nokta && <button className={ustDugme} aria-pressed={ledAcik} onClick={() => ayarla({ ledAcik: !ledAcik })}>LED</button>}
              {!koltukta && (
                <button className={ustDugme} aria-pressed={!!nokta} onClick={() => (nokta ? git(depoSecimi, "genel") : git(depoSecimi, "cephe", DIS_NOKTALAR[0].id))}>Dış cephe</button>
              )}
            </div>
            {nokta && (
              <nav aria-label="Dış cephe noktaları" className="absolute inset-x-0 bottom-7 flex gap-2 overflow-x-auto px-3 py-1 [scrollbar-width:none] genis:justify-center">
                {DIS_NOKTALAR.map((n) => (
                  <button key={n.id} className={`${ustDugme} shrink-0 whitespace-nowrap`} aria-pressed={n.id === nokta.id} onClick={() => git(depoSecimi, "cephe", n.id)}>{n.ad}</button>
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
              <a href="https://www.openstreetmap.org/copyright" tabIndex={-1} className="absolute right-2 bottom-1 rounded bg-white/75 px-1.5 text-xs text-gece/80 hover:underline">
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
          className="flex min-h-12 items-center justify-between gap-3 bg-lacivert px-4 text-left font-bold text-white genis:hidden"
          aria-expanded={acik} aria-controls="secim-govde" onClick={() => setAcik(!acik)}
        >
          <span className="truncate">{!sayacDisarida ? tamAd : loca ? `${ad}, no ${loca.no}` : ad}</span>
          <span className="shrink-0 text-sari">{acik ? "Kapat" : "Değiştir"}</span>
        </button>

        <div id="secim-govde" className="govde bg-zemin" data-acik={acik}>
          <div className="space-y-4 p-4 genis:px-6">
            {hata && <p role="alert" className="rounded-lg bg-[#fff0b8] px-4 py-3 font-medium text-gece">{hata}</p>}
            <div className="grid grid-cols-2 gap-2">
              <div className="col-span-2">
                <Secici ad="Tribün" deger={blok.tribun} degis={(v) => tribunKatSec(v as Tribun, blok.kat)} secenekler={Object.entries(TRIBUN_SECENEGI)} />
              </div>
              <Secici ad="Kat" deger={blok.kat} degis={(v) => tribunKatSec(blok.tribun, v as Kat)} secenekler={Object.entries(KAT_ADI).filter(([k]) => bloklar.some((b) => b.tribun === blok.tribun && b.kat === k))} />
              {loca ? (
                <Secici
                  izgara ad={loca.grup.etiket} deger={loca.x} degis={(v) => sec({ ...secim, koltuk: Number(v) * loca.grup.koltuk + loca.koltuk })}
                  secenekler={Array.from({ length: loca.grup.adet }, (_, i) => [i, loca.grup.ad(i)])}
                />
              ) : (
                <Secici
                  izgara ad="Blok" deger={blok.id} degis={blokSec}
                  secenekler={bloklar.filter((b) => b.tribun === blok.tribun && b.kat === blok.kat).map((b) => [b.id, b.harf])}
                />
              )}
              {!sayacDisarida && sayaclar}
            </div>
            <div className="rounded-2xl bg-white p-3">
              <MiniPlan secili={blok.id} sec={blokSec} />
              <dl className="mt-2 grid grid-cols-[1.5fr_1fr] gap-2 border-t border-cizgi/60 px-1 pt-3">
                {[["Saha merkezine uzaklık", olcu.uzaklik], ["Göz hizası", olcu.yukseklik]].map(([k, v]) => (
                  <div key={k} className="flex flex-col-reverse">
                    <dt className="text-sm text-soluk">{k}</dt>
                    <dd className="text-xl leading-tight font-bold tabular-nums">≈ {Math.round(Number(v))} m</dd>
                  </div>
                ))}
              </dl>
            </div>
            <p className="text-sm leading-relaxed text-soluk">
              {ad} {loca ? `katında ${loca.grup.adet} ${loca.grup.etiket.toLocaleLowerCase("tr")}` : `blokta ${siralar.length} sıra`}, {blokAdedi(blok)} koltuk var.
              {!blok.dogrulandi && " Sayılar yaklaşık. Sıra 1 sahaya en yakın sıradır; numaralar biletindekiyle birebir eşleşmeyebilir."}
            </p>
            <p className="text-sm text-soluk">
              Resmî site değildir. <Link href="/kaynaklar" className="font-semibold text-lacivert underline underline-offset-2">Kaynaklar ve notlar</Link>
            </p>
          </div>
        </div>

        {/* Telefonda sıra ve koltuk, manzara görünürken buradan değişir. */}
        {sayacDisarida && <div className="grid grid-cols-2 gap-2 px-3 py-2 yatay:grid-cols-1">{sayaclar}</div>}
        <div className="grid grid-cols-[1fr_auto_auto] gap-x-2 gap-y-1 border-t border-cizgi bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] yatay:mt-auto yatay:grid-cols-2 yatay:py-2 genis:grid-cols-2 genis:px-6 genis:pt-4 genis:pb-3">
          <button
            className="min-h-13 rounded-xl bg-sari px-3 text-lg yatay:col-span-2 yatay:min-h-11 genis:col-span-2 font-bold transition-colors hover:bg-[#ffdc4d] active:bg-[#f5c600]"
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

      <p aria-live="polite" className={bildirim ? "fixed top-4 left-1/2 z-20 -translate-x-1/2 rounded-lg bg-gece px-4 py-2.5 font-semibold text-white" : "sr-only"}>
        {bildirim || (koltukta && hazir ? `${tamAd} koltuğundan saha görünüyor` : "")}
      </p>
    </main>
  );
}
