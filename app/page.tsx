import type { Metadata } from "next";
import Link from "next/link";
import { Anlati } from "@/components/anasayfa/Anlati";
import { Plan } from "@/components/anasayfa/Plan";
import { SAHA } from "@/lib/halka";
import { blokAdedi } from "@/lib/koltuk";
import { bloklar } from "@/lib/veri";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const toplam = bloklar.reduce((t, b) => t + blokAdedi(b), 0).toLocaleString("tr-TR");

const RAKAMLAR: [string, string][] = [
  [String(bloklar.length), "blok, dört tribünde. Her birinin kendi sayfası ve bağlantısı var."],
  [`${SAHA.boy} × ${SAHA.en}`, "metre saha, hibrit çim."],
  ["45.798", "seyirci. 8 Ocak 2023'teki Galatasaray derbisi, Vikipedi'ye göre stadın rekoru."],
  ["2", "kat loca, Maraton tribününün iki katı arasında."],
];

const TARIH: [string, string, string][] = [
  ["1908", "Papazın Çayırı'nda ilk saha", "Kadıköy'de top oynanan çayır, Union Club sahası adıyla düzenlendi."],
  ["1930'lar", "Saha Fenerbahçe'nin", "Kulüp sahayı 1930'ların başında satın aldı; adı Fenerbahçe Stadyumu oldu."],
  ["1982", "18 yıl sonra yeniden", "Yeniden yapılan stat 19 Eylül'de kapılarını açtı."],
  ["1998", "Şükrü Saracoğlu", "22 Temmuz'da stada kulübün eski başkanının adı verildi."],
  ["1999-2006", "Tribün tribün yenileme", "Kale arkaları, Maraton ve son olarak bugünkü Fenerium sırayla baştan yapıldı."],
  ["2009", "UEFA Kupası finali", "20 Mayıs'ta Shakhtar Donetsk, Werder Bremen'i Kadıköy'de yenip kupayı aldı."],
  ["2025", "Chobani Stadyumu", "30 Temmuz'da imzalanan anlaşmayla tam adı Chobani Stadyumu Fenerbahçe Şükrü Saracoğlu Spor Kompleksi oldu."],
];

const govde = "mx-auto max-w-7xl px-5 genis:px-12";
const baslik = "belir genis-yazi max-w-[16ch] text-4xl leading-[1.02] font-extrabold genis:text-6xl";

export default function AnaSayfa() {
  return (
    <div className="anasayfa">
      <header className="fixed inset-x-0 top-0 z-20 bg-linear-to-b from-gece from-50% to-transparent">
        <div className="flex h-16 items-center justify-between gap-4 px-5 genis:h-20 genis:px-12">
          {/* eslint-disable-next-line @next/next/no-img-element -- 2 KB'lık SVG, küçültmeye gerek yok */}
          <a href="#durak-0" className="flex min-h-11 items-center gap-2 font-bold whitespace-nowrap genis:gap-2.5"><img src="/icon.svg" alt="" width={40} height={40} className="size-9 genis:size-10" />Chobani Stadyumu</a>
          <nav aria-label="Ana menü" className="flex items-center gap-1 text-[0.9375rem] font-semibold">
            {[["#plan", "Oturma planı"], ["#rakamlar", "Rakamlar"], ["#tarihce", "Tarihçe"]].map(([yol, ad]) => (
              <a key={yol} href={yol} className="hidden min-h-11 items-center rounded-lg px-4 text-white/80 transition-colors hover:text-white genis:flex">{ad}</a>
            ))}
            <Link href="/stadyum" className="flex min-h-11 items-center rounded-xl bg-white px-4 font-bold whitespace-nowrap genis:ml-2 genis:px-5 text-gece transition-colors hover:bg-sari">3B stadyum</Link>
          </nav>
        </div>
      </header>

      <main>
        <Anlati toplam={toplam} />

        <section id="plan" className="relative z-1 bg-zemin py-24 genis:py-28">
          <div className={govde}>
            <h2 className={baslik}>Biletindeki yeri seç, <span className="text-sari">otur.</span></h2>
            <p className="belir mt-5 max-w-lg text-lg leading-relaxed text-soluk">Plandan bir bloğa dokun ya da listeden bul. Sırayı ve koltuğu ayarla, sahayı tam oradan gör.</p>
            <Plan />
          </div>
        </section>

        <section id="rakamlar" className="bg-zemin py-20 genis:py-32">
          <div className={govde}>
            <h2 className="sr-only">Rakamlarla stadyum</h2>
            <p className="belir genis-yazi text-[clamp(4.5rem,17vw,16rem)] leading-[0.85] font-extrabold text-sari tabular-nums">{toplam}</p>
            <p className="belir mt-6 max-w-xl text-xl leading-relaxed genis:text-2xl">koltuğun her biri tek tek yerleştirildi. Hangisini seçersen seç, bağlantısını arkadaşınla paylaşabilirsin.</p>
            <dl className="mt-16 grid gap-x-10 sm:grid-cols-2 genis:mt-24">
              {RAKAMLAR.map(([sayi, metin]) => (
                <div key={metin} className="belir flex flex-col-reverse justify-end border-t border-cizgi py-8 genis:py-10">
                  <dt className="mt-3 max-w-sm leading-relaxed text-soluk">{metin}</dt>
                  <dd className="genis-yazi text-5xl leading-none font-extrabold tabular-nums genis:text-6xl">{sayi}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="tarihce" className="bg-zemin py-20 genis:py-32">
          <div className={govde}>
            <h2 className={baslik}>Aynı çayır, bir asırdan uzun.</h2>
            <ol className="mt-12 genis:mt-20">
              {TARIH.map(([yil, ad, metin]) => (
                <li key={yil} className="belir group grid gap-x-10 gap-y-2 border-t border-cizgi py-7 genis:grid-cols-[1.1fr_1fr_1.2fr] genis:items-baseline genis:py-9">
                  <p className="genis-yazi text-4xl leading-none font-extrabold tabular-nums transition-colors group-hover:text-sari genis:text-6xl">{yil}</p>
                  <h3 className="mt-2 text-xl font-bold genis:mt-0">{ad}</h3>
                  <p className="leading-relaxed text-soluk">{metin}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="relative overflow-hidden bg-sari text-gece">
          <div aria-hidden className="cubuklu absolute inset-y-0 right-0 hidden w-[34%] genis:block" />
          <div className={`${govde} relative py-24 genis:py-32`}>
            <h2 className="genis-yazi max-w-[13ch] text-5xl leading-[0.98] font-extrabold genis:text-7xl">Maça gitmeden yerine otur.</h2>
            <Link href="/stadyum" className="mt-10 inline-flex min-h-14 items-center rounded-xl bg-gece px-8 text-lg font-bold text-white transition-colors hover:bg-lacivert">3B stadyumu aç</Link>
          </div>
        </section>
      </main>

      <footer className="bg-zemin py-10 text-soluk">
        <div className={`${govde} flex flex-wrap items-center justify-between gap-x-8 gap-y-4 text-sm leading-relaxed`}>
          <p className="max-w-xl">Bağımsız bir projedir; Fenerbahçe Spor Kulübü&apos;nün resmî sitesi değildir ve bilet satmaz. Manzaralar yaklaşıktır. Çevre verisi © OpenStreetMap katkıcıları.</p>
          <Link href="/kaynaklar" className="font-semibold text-white underline underline-offset-4">Kaynaklar ve notlar</Link>
        </div>
      </footer>
    </div>
  );
}
