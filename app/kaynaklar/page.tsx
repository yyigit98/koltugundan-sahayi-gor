import type { Metadata } from "next";
import Link from "next/link";
import { blokAdedi } from "@/lib/koltuk";
import { bloklar, surum } from "@/lib/veri";

export const metadata: Metadata = { title: "Kaynaklar ve notlar", alternates: { canonical: "/kaynaklar" } };

const toplam = bloklar.reduce((t, b) => t + blokAdedi(b), 0);

const bolumler: [string, string][] = [
  ["Resmî site değildir", "Bu site Fenerbahçe Spor Kulübü'ne ait değildir ve kulüple bağlantısı yoktur. Bilet satmaz."],
  ["Manzaralar yaklaşıktır", `Koltuk düzeni ${surum} sezonu için hazırlanan yaklaşık veriden üretilir. Sıra, koltuk ve yükseklikler stadyumda ölçülmedi; bilet alırken yalnızca bu görüntüye güvenme.`],
  ["Yapı", "Tribünler, çatı, cephe, yedek kulübeleri ve diğer ayrıntılar bu proje için koddan üretildi; yerleri ve ölçüleri yaklaşıktır. LED ve panolardaki PortalGrup reklamı temsilidir, stadyumun gerçek sponsorlarını göstermez. Koltuklardaki FENERBAHÇE, adidas ve SPOR TOTO desenleri gerçek tribün fotoğrafından çıkarıldı, kale yanlarına da adidas logosu kondu; markalar sahiplerine aittir ve bu siteyle bağlantıları yoktur. Hazır bir model veya başka bir sitenin verisi kullanılmadı."],
  ["Dış cephe", "Mağaza ve girişlerin yeri ile biçimi, 2020-2024 tarihli sokak görüntülerine ve Wikimedia Commons fotoğraflarına bakılarak yaklaşık çizildi; hiçbir fotoğraf kullanılmadı. Bugünkü hâli farklı olabilir. Köşe kulelerindeki tabela ve kulüp arması gerçeğine benzetildi; arma Fenerbahçe Spor Kulübü'ne, Chobani adı sahibine aittir. Caddenin eğimi ve diğer sponsor yazıları çizilmedi."],
  ["Fener ve heykeller", "Fenerin yeri OpenStreetMap'ten, biçimi Wikimedia Commons fotoğraflarından. Eda Erdem, Alex de Souza, Lefter, Can Bartu ve Atatürk heykellerinin duruşu ile yeri Wikimedia Commons ve haber fotoğraflarına bakılarak yaklaşık çizildi; kaidelerin dizilişi Gazete Kadıköy'ün Nisan 2024 tarihli fotoğrafına, adların sırası Serbestiyet'teki bir yazıya dayanır. Beşinci kaide 2024'te boştu; bugünkü hâli farklı olabilir. Bahçe düzeni temsilidir."],
  ["Kapasite", `Modelde ${toplam.toLocaleString("tr-TR")} seçilebilir koltuk var. TFF kapasiteyi 47.430, kulübün sitesi 50.530 olarak veriyor; model düşük olan rakamı aşmaz.`],
  ["Numaralandırma", "Blok harfleri 12numara.org ve Ticketfoni'nin planlarıyla karşılaştırıldı. Sıra 1 bizde hep sahaya en yakın sıradır; bazı biletlerde sıralar farklı numaralanır. 1907 bölümünün blok harfleri 12numara.org ile aynıdır, sıra ve koltuk sayısı tahmindir. Protokol bölümünün yeri doğrulanmadığı için seçilemez."],
  ["Diğer kaynaklar", "Maraton Alt E bloğun 704 koltuğu beIN Sports'un 7 Temmuz 2026 tarihli haberine, Maraton Üst'ün renkleri Fotomaç'ın 21 Temmuz 2026 tarihli fotoğrafına dayanır."],
  ["Çevre", "Stadyumun çevresindeki yol, bina, su ve yeşil alanlar © OpenStreetMap katkıcılarının verisinden üretildi (ODbL lisansı, openstreetmap.org/copyright). Kat sayısı bilinmeyen binaların yüksekliği, ağaçlar ve araçlar tahminidir."],
  ["Tarihçe", "Ana sayfadaki tarihler Türkçe ve İngilizce Vikipedi'nin Şükrü Saracoğlu Stadyumu maddelerinden, 2025'teki ad değişikliği Medyascope ve Habertürk haberlerinden derlendi. Sahanın kulübe geçtiği yıl iki maddede farklı verildiği için yaklaşık yazıldı."],
  ["Gizlilik", "Site çerez kullanmaz, ziyaretini izlemez ve kişisel veri toplamaz. Seçtiğin koltuk yalnızca adres çubuğunda durur."],
];

export default function Kaynaklar() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-14">
      <Link href="/stadyum" className="font-semibold text-sari underline underline-offset-4">Stadyuma dön</Link>
      <h1 className="mt-6 text-4xl font-extrabold tracking-tight">Kaynaklar ve notlar</h1>
      <dl className="mt-10 space-y-8">
        {bolumler.map(([baslik, metin]) => (
          <div key={baslik}>
            <dt className="text-lg font-bold">{baslik}</dt>
            <dd className="mt-1 leading-relaxed text-soluk">{metin}</dd>
          </div>
        ))}
      </dl>
    </main>
  );
}
