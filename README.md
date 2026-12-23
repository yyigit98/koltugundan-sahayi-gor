# Koltuğundan sahayı gör

Şükrü Saracoğlu Stadyumu'nda koltuk seçip sahayı oradan 3B gösteren, tamamen statik Next.js sitesi. Resmî site değildir.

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
| `npm run led` | Nötr LED ve pano görsellerini üretir |
| `npm run model -- ham.glb` | Yapı modelini küçültüp yerleştirir (`-- --kaldir` geri alır) |

## Nerede ne var

- `data/bloklar.2026-27.json`: koltuk verisinin tek kaynağı. 3B koltuklar, menü, bağlantılar ve tıklama buradan beslenir.
- `data/paket.json`: aynı verinin tarayıcıya giden sıkı hâli; `npm run dev` ve `npm run build` kendiliğinden yeniler, elle düzenleme.
- `data/led.json`: LED şeritleri ve çatı altındaki reklam panoları (`panolar`). Panoya kendi görselini koymak için `public/pano/` altına ekleyip `gorsel` alanını değiştir. `gorsel: null` olan içerik ve `aktif: false` olan şerit çizilmez.
- `lib/`: Three.js'e bağlı olmayan hesaplar. `lib/yapi.ts` gri kutu yapıyı, `lib/halka.ts` ana ölçüleri tutar.
- `lib/cati.ts`: çatı membranı ve üstündeki MUSTAFA KEMAL ATATÜRK yazısı; oranlar hava fotoğrafından alındı.
- `lib/loca.ts`: iki katlı loca terasları ve loca numaraları.
- `lib/ayrinti.ts`: ince ayrıntılar (parmaklık, korkuluk, kulübe, tünel, kale, sıra ve koltuk numaraları).
- `components/sahne/`: 3B sahne. Yeni bir JSX etiketi kullanınca `Tuval.tsx` içindeki `extend` listesine ekle.
- `components/arayuz/`: seçim paneli ve plan.

Maraton ve Fenerium 9'ar blok (A-I). Kale arkaları köşeleri de kapsar: alt kat I-P, üst kat A-H. Maraton'da Loca 1 (1-34) ve Loca 2 (101-130) seçilebilir. Fenerium'un Protokol ve 1907 bölümleri doğrulanmadığı için yalnızca görünür.

**Kapasite:** TFF 47.430, kulübün sitesi 50.530 diyor. Model düşük olanı aşamaz; `npm test` denetler.

**Performans bütçesi:** en fazla 100 çizim, 350 bin üçgen ve 350 KB JavaScript; `npm run test:e2e` denetler.

**Veri yaklaşıktır.** Ölçüler koddan türetildi, stadyumda doğrulanmadı. Bir bloğu düzeltince satırlarını elle değiştir ve `dogrulandi: true` yap; arayüzdeki "yaklaşık" notu o blokta kalkar.

## Yol haritası durumu

| Faz | Durum |
| --- | --- |
| 0 Hazırlık | Kod dışı işler bekliyor: model izni, ticari kullanım kararı, hukukçu görüşü, GitHub ve Vercel, güncel fotoğraflar |
| 1 Gri kutu prototip | Kod tamam. Kabul için gerçek iPhone ve Android'de deneme kaldı |
| 2 Model ve veri | Koltuk çizimi, tıklama, model hazırlama komutu tamam. Gerçek model ve ayrıntıların fotoğrafla doğrulanması kaldı |
| 3 Arayüz ve LED içeriği | Kod tamam. Kendi markanın LED görselleri kaldı |
| 4 Performans | İsteğe bağlı çizim, önbellek, boyut denetimi tamam. Orta seviye telefonda kare hızı ve 4G ölçümü kaldı |
| 5 Yayın | Blok sayfaları, site haritası, güvenlik başlıkları tamam. Alan adı, hata izleme, aydınlatma metni ve geri alma denemesi kaldı |

Yol haritasından sapmalar:

- `drei` yalnızca model yüklenirken kullanılır ve hazır `<Canvas>` yerine küçük bir tuval vardır: JavaScript 438 KB'tan 380 KB'a indi (gzip). Model kodu yokken yayın boyutu 340 KB (Brotli).
- Model eklenince JavaScript yaklaşık 373 KB olur ve 350 KB sınırını aşar; boyut testi bunu yakalar. O aşamada ya sınır ya kapsam yeniden konuşulmalı.
- CSP `'unsafe-inline'` betiklere izin verir: tamamen statik sayfalarda Next.js buna ihtiyaç duyar.

## Yayın

Vercel'de depoyu içe aktarmak yeterli. `NEXT_PUBLIC_SITE_URL` (ör. `https://alanadi.com`) tanımlanana kadar site arama motorlarına kapalıdır. Sponsor, reklam veya satış olacaksa Hobby planı yetmez.
