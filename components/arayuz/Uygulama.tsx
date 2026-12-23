"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { SahneYukleyici } from "@/components/SahneYukleyici";
import { adresOku } from "@/lib/adres";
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

function Secici({ ad, deger, secenekler, degis, buyuk }: {
  ad: string; deger: string | number; secenekler: [string | number, string][]; degis: (v: string) => void; buyuk?: boolean;
}) {
  return (
    <label className="block border-white/25 px-3 py-2 [&:not(:first-child)]:border-l">
      <span className="block text-sm text-white/75" aria-hidden>{ad}</span>
      <select aria-label={ad} className={`secici ${buyuk ? "text-3xl tabular-nums" : "text-base"}`} value={deger} onChange={(e) => degis(e.target.value)}>
        {secenekler.map(([v, m]) => <option key={v} value={v}>{m}</option>)}
      </select>
    </label>
  );
}

function Adim({ ad, eksi, arti, eksiAd, artiAd }: { ad: string; eksi: (() => void) | null; arti: (() => void) | null; eksiAd: string; artiAd: string }) {
  const sinif = "size-11 rounded-lg border border-cizgi bg-white text-xl font-bold enabled:hover:border-lacivert disabled:opacity-35";
  return (
    <div className="flex items-center gap-2">
      <button className={sinif} aria-label={eksiAd} disabled={!eksi} onClick={eksi ?? undefined}>−</button>
      <span className="flex-1 text-center font-semibold">{ad}</span>
      <button className={sinif} aria-label={artiAd} disabled={!arti} onClick={arti ?? undefined}>+</button>
    </div>
  );
}

export function Uygulama({ baslangicBlok }: { baslangicBlok?: string }) {
  const { secim: depoSecimi, mod, ledAcik, catiAcik, durbun, hazir, ayarla } = useDepo();
  const [hata, setHata] = useState<string | null>(null);
  const [acik, setAcik] = useState(false);
  const [bildirim, setBildirim] = useState("");

  // Adres çubuğu → durum: ilk açılış ve geri/ileri tuşları.
  useEffect(() => {
    const oku = () => {
      const r = adresOku(location.pathname, location.search, blokBul);
      ayarla({ secim: r.secim, mod: r.mod, durbun: false });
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
  const olcu = manzaraOlcusu(blok, secim);
  const ad = blokAdi(blok);
  const tamAd = koltukAdi(blok, secim);
  const manzara = `${blokTanimi(blok)} manzarası`;
  const loca = grupYeri(blok, secim);
  const baslikBlok = depoSecimi || baslangicBlok ? manzara : SITE;

  useEffect(() => {
    if (!depoSecimi) return;
    const baslik = `${koltukta ? tamAd : manzara} | ${SITE}`;
    const yaz = () => { if (document.title !== baslik) document.title = baslik; };
    yaz();
    // Next, sayfanın kendi başlığını sonradan geri yazabiliyor.
    const izle = new MutationObserver(yaz);
    izle.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => izle.disconnect();
  }, [depoSecimi, koltukta, tamAd, manzara]);

  useEffect(() => {
    if (!bildirim) return;
    const z = setTimeout(() => setBildirim(""), 3500);
    return () => clearTimeout(z);
  }, [bildirim]);

  const sec = useCallback((s: Secim, m = useDepo.getState().mod) => {
    setHata(null);
    git(s, m);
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

  const paylas = async () => {
    git(secim, mod);
    const veri = { title: tamAd, url: location.href };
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

  const ikincil = "min-h-11 rounded-lg border border-cizgi bg-white px-3 font-semibold hover:border-lacivert disabled:opacity-40";
  const ustDugme = "min-h-11 rounded-lg bg-white/95 px-4 font-semibold shadow-sm hover:bg-white aria-pressed:bg-lacivert aria-pressed:text-white";

  return (
    <main className="uygulama">
      <header className="px-4 py-3 [grid-area:baslik] min-[900px]:px-6 min-[900px]:pt-7 min-[900px]:pb-4">
        <h1 className="text-xl leading-tight font-extrabold tracking-tight min-[900px]:text-[2rem] min-[900px]:leading-[1.05]">{baslikBlok}</h1>
        <p className="mt-2 hidden text-soluk min-[900px]:block">Bir koltuk seç, sahayı oradan gör.</p>
      </header>

      <section aria-label="3B stadyum" className="relative min-h-0 overflow-hidden bg-[#c3d3e4] [grid-area:sahne]">
        <SahneYukleyici />
        <Ipucu />
        {hazir && (
          <>
            {koltukta ? <Plaka blok={blok} secim={secim} /> : <TribunAdlari secili={depoSecimi ? blok.tribun : null} sec={(t) => tribunKatSec(t, blok.kat)} />}
            <div className="absolute top-3 right-3 flex gap-2">
              {koltukta && (
                <button className={ustDugme} aria-pressed={durbun} onClick={() => ayarla({ durbun: !durbun })}>Dürbün</button>
              )}
              {!koltukta && (
                <button className={ustDugme} aria-pressed={catiAcik} onClick={() => ayarla({ catiAcik: !catiAcik })}>Çatı</button>
              )}
              <button className={ustDugme} aria-pressed={ledAcik} onClick={() => ayarla({ ledAcik: !ledAcik })}>LED</button>
            </div>
            <p className="pointer-events-none absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] rounded-md bg-gece/80 px-3 py-1.5 text-sm text-white">
              {koltukta ? (
                <>Çevreye bakmak için sürükle{!blok.dogrulandi && " · Yaklaşık manzara"}</>
              ) : (
                <>
                  <span className="pointer-coarse:hidden">Döndürmek için sürükle, yakınlaşmak için tekerleği çevir</span>
                  <span className="hidden pointer-coarse:inline">Tek parmakla döndür, iki parmakla yakınlaş</span>
                </>
              )}
            </p>
            {!koltukta && (
              <a href="https://www.openstreetmap.org/copyright" tabIndex={-1} className="absolute right-2 bottom-1 rounded bg-white/75 px-1.5 text-xs text-gece/80 hover:underline">
                © OpenStreetMap
              </a>
            )}
          </>
        )}
      </section>

      <aside aria-label="Koltuk seçimi" className="relative z-10 flex min-h-0 flex-col bg-zemin [grid-area:panel]">
        <button
          className="flex min-h-12 items-center justify-between gap-3 bg-lacivert px-4 text-left font-bold text-white min-[900px]:hidden"
          aria-expanded={acik} aria-controls="secim-govde" onClick={() => setAcik(!acik)}
        >
          <span className="truncate">{tamAd}</span>
          <span className="shrink-0 text-sari">{acik ? "Kapat" : "Değiştir"}</span>
        </button>

        <div id="secim-govde" className="govde bg-zemin" data-acik={acik}>
          <div className="space-y-4 p-4 min-[900px]:px-6">
            {hata && <p role="alert" className="rounded-lg bg-[#fff0b8] px-4 py-3 font-medium text-gece">{hata}</p>}
            <div className="overflow-hidden rounded-xl bg-lacivert text-white">
              <div className="grid grid-cols-[1.7fr_1fr] border-b-2 border-dashed border-white/40">
                <Secici ad="Tribün" deger={blok.tribun} degis={(v) => tribunKatSec(v as Tribun, blok.kat)} secenekler={Object.entries(TRIBUN_SECENEGI)} />
                <Secici ad="Kat" deger={blok.kat} degis={(v) => tribunKatSec(blok.tribun, v as Kat)} secenekler={Object.entries(KAT_ADI).filter(([k]) => bloklar.some((b) => b.tribun === blok.tribun && b.kat === k))} />
              </div>
              <div className="grid grid-cols-3 text-sari">
                {loca ? (
                  <Secici
                    buyuk ad={loca.grup.etiket} deger={loca.x} degis={(v) => sec({ ...secim, koltuk: Number(v) * loca.grup.koltuk + loca.koltuk })}
                    secenekler={Array.from({ length: loca.grup.adet }, (_, i) => [i, loca.grup.ad(i)])}
                  />
                ) : (
                  <Secici
                    buyuk ad="Blok" deger={blok.id} degis={blokSec}
                    secenekler={bloklar.filter((b) => b.tribun === blok.tribun && b.kat === blok.kat).map((b) => [b.id, b.harf])}
                  />
                )}
                <Secici
                  buyuk ad="Sıra" deger={secim.sira} degis={(v) => sec(sinirla(blok, Number(v), secim.koltuk))}
                  secenekler={siralar.map((s) => [s.no, String(s.no)])}
                />
                <Secici
                  buyuk ad="Koltuk" deger={secim.koltuk} degis={(v) => sec({ ...secim, koltuk: Number(v) })}
                  secenekler={loca
                    ? Array.from({ length: loca.grup.koltuk }, (_, i) => [secim.koltuk - loca.koltuk + 1 + i, String(i + 1)])
                    : Array.from({ length: sira.adet }, (_, i) => [sira.ilkKoltuk + i, String(sira.ilkKoltuk + i)])}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Adim ad="Sıra" eksiAd="Öndeki sıra" artiAd="Arkadaki sıra" eksi={siraGit(siraNo - 1)} arti={siraGit(siraNo + 1)} />
              <Adim ad="Koltuk" eksiAd="Önceki koltuk" artiAd="Sonraki koltuk" eksi={koltukGit(secim.koltuk - 1)} arti={koltukGit(secim.koltuk + 1)} />
            </div>
            <MiniPlan secili={blok.id} sec={blokSec} />
            <p className="text-sm leading-relaxed text-soluk">
              Bu koltuk saha merkezine yaklaşık {Math.round(olcu.uzaklik)} m uzakta, göz hizası {Math.round(olcu.yukseklik)} m yukarıda.{" "}
              {ad} {loca ? `katında ${loca.grup.adet} ${loca.grup.etiket.toLocaleLowerCase("tr")}` : `blokta ${siralar.length} sıra`}, {blokAdedi(blok)} koltuk var.
              {!blok.dogrulandi && " Sayılar yaklaşık. Sıra 1 sahaya en yakın sıradır; numaralar biletindekiyle birebir eşleşmeyebilir."}
            </p>
            <p className="text-sm text-soluk">
              Resmî site değildir. <Link href="/kaynaklar" className="font-semibold text-lacivert underline underline-offset-2">Kaynaklar ve notlar</Link>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 border-t border-cizgi p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] min-[900px]:px-6 min-[900px]:py-4">
          <button
            className="col-span-2 min-h-12 rounded-lg bg-sari px-4 text-lg font-extrabold hover:bg-[#ffdc4d]"
            onClick={() => { setAcik(false); sec(secim, koltukta ? "genel" : "koltuk"); }}
          >
            {koltukta ? "Stadyumun tamamına dön" : "Bu koltuktan gör"}
          </button>
          <button className={ikincil} onClick={paylas}>Bağlantıyı paylaş</button>
          <button
            className={ikincil} disabled={!hazir}
            onClick={async () => (await import("@/lib/kart")).kartIndir(tamAd, `Yaklaşık manzara · Saha merkezine ${Math.round(olcu.uzaklik)} m`, `${secim.blok}-${secim.sira}-${secim.koltuk}.png`)}
          >
            Görseli indir
          </button>
        </div>
      </aside>

      <p aria-live="polite" className={bildirim ? "fixed top-4 left-1/2 z-20 -translate-x-1/2 rounded-lg bg-gece px-4 py-2.5 font-semibold text-white" : "sr-only"}>
        {bildirim || (koltukta && hazir ? `${tamAd} koltuğundan saha görünüyor` : "")}
      </p>
    </main>
  );
}
