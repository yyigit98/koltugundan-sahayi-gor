# Koltuğundan sahayı gör

Chobani Stadyumu'nda (Fenerbahçe Şükrü Saracoğlu Spor Kompleksi) koltuk seçip sahayı oradan 3B gösteren, tamamen statik Next.js sitesi. Resmî site değildir; Fenerbahçe SK ile bağlantısı yoktur.

| Stadyumun tamamı | Koltuktan görünüm |
| --- | --- |
| ![Stadyumun ve çevresinin üstten görünümü](docs/genel.webp) | ![Maraton Alt E bloktan sahanın görünümü](docs/koltuk.webp) |

- Ana sayfada, kaydırdıkça çatısı kalkan ve bir koltukta biten stadyum turu; oturma planı, rakamlar ve tarihçe.
- Gece ve gündüz ışığı.
- 71 blokta 47.048 seçilebilir koltuk; her koltuğun paylaşılabilir bağlantısı var.
- Koltuğun üzerine gelince bilgi, seçince canlı bakış yönü ve dürbün.
- Yaklaşınca çatı açılır, 71 bloğun harfleri tribünlerin üstünde belirir; "Bloklar" düğmesi tepeden plana geçer.
- Sokaktan 360° dış cephe: iki Fenerium mağazası, kulüp ve Maraton girişleri, iki kale arkası (`/stadyum?nokta=fenerium`).
- Gerçek yol ve binalardan üretilen çevre, güneşli ve bulutlu gökyüzü.
- Telefonda ve masaüstünde çalışır; sunucu gerektirmez.

## Kurulum

Node.js 22.18 veya üstü gerekir.

```bash
npm install
npm run dev        # http://localhost:3000
```

| Komut | İş |
| --- | --- |
| `npm test` | Koltuk, veri, LED, kamera ve saha görünürlüğü testleri |
| `npm run build && npm run test:e2e` | Tarayıcı testleri ve boyut bütçesi (ilk seferde `npx playwright install chromium-headless-shell`) |
| `npm run lint`, `npm run tip` | Kod ve tip denetimi |
| `npm run veri` | Yaklaşık koltuk ve LED verisini yeniden üretir; `dogrulandi: true` kayıtları korur |
| `npm run led` | LED, pano ve tabela görsellerini üretir |
| `npm run doku` | Beton ve çim dokularını üretir |
| `npm run gokyuzu` | Koltuk görünümündeki güneşli, bulutlu gökyüzünü üretir |
| `npm run cevre` | Stadyumun çevresini `data/osm/cevre.json` verisinden üretir (yaklaşık 40 sn) |
| `npm run cephe` | `lib/cephe.ts` ve `lib/sokak.ts` değişince dış cephe dosyalarını yeniden üretir |
| `npm run model -- ham.glb` | Yapı modelini küçültüp yerleştirir (`-- --kaldir` geri alır) |

## Nerede ne var

- `data/bloklar.2026-27.json`: koltuk verisinin tek kaynağı. 3B koltuklar, menü, bağlantılar ve tıklama buradan beslenir.
- `data/paket.json`: aynı verinin tarayıcıya giden sıkı hâli; `npm run dev` ve `npm run build` kendiliğinden yeniler, elle düzenleme.
- `data/led.json`: LED şeritleri ve çatı altındaki reklam panoları (`panolar`). Panoya kendi görselini koymak için `public/pano/` altına ekleyip `gorsel` alanını değiştir. Şeride `video` verilirse ortak içerik yerine o video döngüyle oynar (localar arasındaki `loca` şeridi böyledir). `gorsel: null` olan içerik ve `aktif: false` olan şerit çizilmez.
- `lib/`: Three.js'e bağlı olmayan hesaplar. `lib/yapi.ts` gri kutu yapıyı, `lib/halka.ts` ana ölçüleri tutar.
- `lib/cati.ts`: çatı membranı ve üstündeki MUSTAFA KEMAL ATATÜRK yazısı; oranlar hava fotoğrafından alındı.
- Kuzey ve Güney'in iki katı arasındaki boşluk `lib/yapi.ts` içindeki `kaleBoslugu`, blokların içinden geçen girişler (Maraton Alt E'nin kapısı dahil) `oyukGiris` ile çizilir; ölçüleri `lib/halka.ts` içindeki `kaleUst`, `KALE_GIRIS` ve `KAPI`.
- `lib/loca.ts`: iki katlı loca terasları ve loca numaraları.
- `lib/cephe.ts`: dış cephe, ek bina, mağazalar ve girişler; `lib/sokak.ts`: yol, kaldırım, araçlar (yalnızca Dış cephe açılınca iner). Bakış noktaları `lib/noktalar.ts` içindedir. Yerler sokak görüntülerinden yaklaşık çıkarıldı.
- `lib/ayrinti.ts`: ince ayrıntılar (parmaklık, korkuluk, kulübe, tünel, kale, sıra ve koltuk numaraları).
- `lib/peyzaj.ts`: deniz feneri ve bahçesi, stat önündeki heykeller (Eda Erdem, Alex, Lefter, Can Bartu, Atatürk) ve boş beşinci kaide, duraklar. Değişince `npm run cephe`.
- `lib/donanim.ts`: Fenerium orta girişi, yayın kabini, deplasman ayırıcısı, örtüler ve çatı altı taşıyıcıları.
- `components/sahne/yorunge.ts`: döndürme ve yakınlaşma; hazır OrbitControls yerine kullanılan küçük sürüm.
- `components/sahne/`: 3B sahne. Yeni bir JSX etiketi kullanınca `Tuval.tsx` içindeki `extend` listesine ekle.
- `lib/blok-etiket.ts`: blok harflerinin yeri; açılma eşiği `lib/kamera.ts` içindeki `blokGorunumu`.
- `components/arayuz/`: seçim paneli ve plan.
- `app/page.tsx`, `components/anasayfa/`: ana sayfa. Turun kamera durakları `lib/anlati.ts` içindedir, metinleri `Anlati.tsx` içinde; ikisi aynı sayıda olmalı.

Maraton ve Fenerium 9'ar blok (A-I). Kale arkaları köşeleri de kapsar: alt kat I-P, üst kat A-H. Maraton'da Loca 1 (1-34) ve Loca 2 (101-130) seçilebilir. Fenerium'un üst terası 1907 (A-N) olarak seçilir; Protokol'ün yeri doğrulanmadığı için seçilemez.

**Kapasite:** TFF 47.430, kulübün sitesi 50.530 diyor. Model düşük olanı aşamaz; `npm test` denetler.

**Performans bütçesi:** en fazla 100 çizim, 350 bin üçgen ve 350 KB JavaScript; `npm run test:e2e` denetler.

**Veri yaklaşıktır.** Ölçüler koddan türetildi, stadyumda doğrulanmadı. Bir bloğu düzeltince satırlarını elle değiştir ve `dogrulandi: true` yap; arayüzdeki "yaklaşık" notu o blokta kalkar.

## Yol haritası durumu

| Faz | Durum |
| --- | --- |
| 0 Hazırlık | Kod dışı işler bekliyor: model izni, ticari kullanım kararı, hukukçu görüşü, Vercel, güncel fotoğraflar |
| 1 Gri kutu prototip | Kod tamam. Kabul için gerçek iPhone ve Android'de deneme kaldı |
| 2 Model ve veri | Koltuk çizimi, tıklama, model hazırlama komutu tamam. Gerçek model ve ayrıntıların fotoğrafla doğrulanması kaldı |
| 3 Arayüz ve LED içeriği | Tamam. LED ve panolarda PortalGrup var |
| 4 Performans | İsteğe bağlı çizim, önbellek, boyut denetimi tamam. 4G benzetiminde stadyum 2,4 sn'de görünüyor. Gerçek telefonda ölçüm kaldı |
| 5 Yayın | Blok sayfaları, site haritası, güvenlik başlıkları tamam. Alan adı, hata izleme, aydınlatma metni ve geri alma denemesi kaldı |

Yol haritasından sapmalar:

- `drei` yalnızca model yüklenirken kullanılır ve hazır `<Canvas>` yerine küçük bir tuval vardır: JavaScript 438 KB'tan 380 KB'a indi (gzip). Model kodu yokken yayın boyutu 345 KB (Brotli).
- Model eklenince JavaScript yaklaşık 30 KB artar ve 350 KB sınırını aşar; boyut testi bunu yakalar. O aşamada ya sınır ya kapsam yeniden konuşulmalı.
- CSP `'unsafe-inline'` betiklere izin verir: tamamen statik sayfalarda Next.js buna ihtiyaç duyar.

## Yayın

Vercel'de depoyu içe aktarmak yeterli. `NEXT_PUBLIC_SITE_URL` (ör. `https://alanadi.com`) tanımlanana kadar site arama motorlarına kapalıdır. Sponsor, reklam veya satış olacaksa Hobby planı yetmez.

## Haklar

- Çevre verisi © OpenStreetMap katkıcıları, [ODbL](https://www.openstreetmap.org/copyright). Ekrandaki "© OpenStreetMap" yazısı kaldırılmamalı.
- Stadyum geometrisi, dokular ve pano görselleri bu projede üretildi. `app/icon.svg` de bu proje için çizildi; `favicon.ico` ve `apple-icon.png` ondan üretilir. Kulüp arması için aşağıya bak.
- `marka/fenerbahce.png` Fenerbahçe Spor Kulübü'nün armasıdır; dış cephedeki kule tabelalarında (24 Aralık 2026) ve Maraton Alt E'deki kapının üstünde (30 Aralık 2026), proje sahibinin bu tarihlerde bildirdiği izinle kullanılır. İznin belgesi depoda değildir.
- `marka/portalgrup.svg` PortalGrup'un resmî logosudur (portalgrup.com). LED ve kale arkası panolarında sloganıyla kullanılır.
- Koltuklardaki ve kale yanlarındaki adidas logosu ile SPOR TOTO yazısı gerçek stadyumdan esinlenir (`lib/desen.ts`, `KALIPLAR`). Marka sahiplerinden izin alınmadı; ticari kullanımdan önce alınmalı.
- Kod için bir lisans seçilmedi; tüm hakları saklıdır.
