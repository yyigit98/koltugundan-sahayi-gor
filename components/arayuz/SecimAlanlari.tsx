"use client";
import { sinirla, siraBul, varsayilanSecim } from "@/lib/koltuk";
import { grupYeri } from "@/lib/loca";
import type { Blok, Kat, Secim, Tribun } from "@/lib/tipler";
import { blokBul, bloklar, KAT_ADI, TRIBUN_SECENEGI } from "@/lib/veri";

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

export function Simge({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

/** Tribün veya kat değişince aynı harfli blokta kalır. Kale arkalarında loca yok; oraya geçilince alt kata inilir. */
export function tribunKat(blok: Blok, t: Tribun, k: Kat): Secim {
  const kat = bloklar.some((b) => b.tribun === t && b.kat === k) ? k : "alt";
  const adaylar = bloklar.filter((b) => b.tribun === t && b.kat === kat);
  return varsayilanSecim(adaylar.find((b) => b.harf === blok.harf) ?? adaylar[0]);
}

/** Tribün, kat ve blok alanları ile sıra ve koltuk sayaçları; ana sayfa ve stadyum ortak kullanır. */
export function secimAlanlari(secim: Secim, sec: (s: Secim) => void) {
  const blok = blokBul(secim.blok)!;
  const sira = siraBul(blok, secim.sira)!;
  const loca = grupYeri(blok, secim);
  const siralar = blok.siralar;
  const siraNo = siralar.indexOf(sira);
  const siraGit = (i: number) => (siralar[i] ? () => sec(sinirla(blok, siralar[i].no, secim.koltuk)) : null);
  const koltukGit = (k: number) =>
    k >= sira.ilkKoltuk && k < sira.ilkKoltuk + sira.adet ? () => sec({ ...secim, koltuk: k }) : null;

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
  const alanlar = (
    <>
      <div className="col-span-2">
        <Secici ad="Tribün" deger={blok.tribun} degis={(v) => sec(tribunKat(blok, v as Tribun, blok.kat))} secenekler={Object.entries(TRIBUN_SECENEGI)} />
      </div>
      <Secici ad="Kat" deger={blok.kat} degis={(v) => sec(tribunKat(blok, blok.tribun, v as Kat))} secenekler={Object.entries(KAT_ADI).filter(([k]) => bloklar.some((b) => b.tribun === blok.tribun && b.kat === k))} />
      {loca ? (
        <Secici
          izgara ad={loca.grup.etiket} deger={loca.x} degis={(v) => sec({ ...secim, koltuk: Number(v) * loca.grup.koltuk + loca.koltuk })}
          secenekler={Array.from({ length: loca.grup.adet }, (_, i) => [i, loca.grup.ad(i)])}
        />
      ) : (
        <Secici
          izgara ad="Blok" deger={blok.id} degis={(v) => sec(varsayilanSecim(blokBul(v)!))}
          secenekler={bloklar.filter((b) => b.tribun === blok.tribun && b.kat === blok.kat).map((b) => [b.id, b.harf])}
        />
      )}
    </>
  );
  return { alanlar, sayaclar };
}
