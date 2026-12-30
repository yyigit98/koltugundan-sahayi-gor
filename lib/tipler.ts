export type Nokta = [number, number, number];

export type Tribun = "maraton" | "fenerium" | "kuzey" | "guney";
/** Orta katlar: Maraton'da Loca 1 (üst) ve Loca 2 (alt), Fenerium'da üst terastaki 1907. */
export type Kat = "alt" | "loca2" | "loca1" | "k1907" | "ust";
export type RenkAdi = "lacivert" | "sari" | "beyaz";
/** Koltuk düzeni: basın bölümünde sıraların önünde masa bulunur. */
export type BlokTipi = "standart" | "basin";

/** Sıra içindeki koltuksuz aralık: `sonra` adet koltuktan sonra `genislik` metre. `giris`: basamak da yoktur, oyuk bir kapı geçer. */
export type Bosluk = { sonra: number; genislik: number; giris?: true };

export type Sira = {
  no: number;
  /** Sıranın iki ucu, basamak yüksekliğinde. Sahadan bakınca `bas` solda, `son` sağda. */
  bas: Nokta;
  son: Nokta;
  ilkKoltuk: number;
  adet: number;
  bosluklar: Bosluk[];
};

export type Blok = {
  id: string;
  tribun: Tribun;
  kat: Kat;
  harf: string;
  renk: RenkAdi;
  /** Yoksa standart. */
  tip?: BlokTipi;
  /** `desenler` listesindeki bir kaydın kimliği. */
  desen: string | null;
  /** Yalnızca sıra, adet ve konumların hepsi doğrulandıysa true. */
  dogrulandi: boolean;
  /** Güvenilir kaynaktan bilinen koltuk toplamı; test bunu denetler. */
  beklenenAdet?: number;
  kaynak?: string;
  siralar: Sira[];
};

/** Komşu blokların koltuklarına boyanan yazı: her bloğa iki harf, boşluk harfi boş bırakır. */
export type Desen = {
  id: string;
  metin: string;
  renk: RenkAdi;
  /** Sahadan bakınca soldan sağa. */
  bloklar: string[];
  /** Harflerin taban çizgisinin oturduğu sıra. */
  tabanSira: number;
  /** Doluysa yazı yerine koltuk koltuk kalıp: her bloğa `KALIPLAR`dan bir ad. */
  kaliplar?: string[];
};

export type StadyumVerisi = { surum: string; desenler: Desen[]; bloklar: Blok[] };

export type LedSerit = {
  id: string;
  yukseklik: number;
  dogrulandi: boolean;
  /** false ise şerit çizilmez; fotoğrafla doğrulanmayı bekler. */
  aktif: boolean;
  /** İlk noktaya geri dönüp halkayı kapatır. */
  kapali: boolean;
  /** Yerde duran pano: arkasına kasa ve ayak çizilir, LED kapalıyken de görünür. */
  kasa?: boolean;
  /** Doluysa ortak içerik sırası yerine bu video döngüyle oynar. `afis` video gelene kadar görünür; `oran` en / boy. */
  video?: { kaynak: string; afis: string; oran: number };
  /** Sahadan bakınca soldan sağa sıralı; yoksa yazı ters okunur. */
  yol: Nokta[];
};
export type LedIcerik = { id: string; gorsel: string | null; sure: number };
/** Baskılı reklam panosu. */
export type Pano = {
  id: string;
  /** Alt köşeler, sahadan bakınca solda ve sağda. */
  sol: Nokta;
  sag: Nokta;
  yukseklik: number;
  /** null ise pano hiç çizilmez. */
  gorsel: string | null;
  /** Görselin kullanılacak yatay aralığı (0-1); bir görsel yan yana panolara bölünebilir. */
  kesit?: [number, number];
  /** Önündeki ince koyu dikmelerin aralığı, metre. */
  dikme?: number;
  /** true ise kasa yerine yalnızca direk çizilir (bayrak). */
  bayrak?: boolean;
  aktif: boolean;
  dogrulandi: boolean;
};
export type LedVerisi = { seritler: LedSerit[]; icerikler: LedIcerik[]; panolar: Pano[] };

export type Secim = { blok: string; sira: number; koltuk: number };
