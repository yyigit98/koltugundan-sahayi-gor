import type { Nokta } from "./tipler.ts";

/**
 * Dört düz tribün ve aralarındaki köşeler. 1 birim = 1 metre, saha merkezi (0, 0, 0).
 * +z Maraton, -z Fenerium, +x kuzey, -x güney.
 */
export const SAHA = { boy: 105, en: 68 };
/** İlk sıraların merkeze uzaklığı ve tribünlerin yarı uzunlukları (uzun kenar, kale arkası). */
export const TRIBUN = { onX: 66.5, onZ: 48.5, uzun: 71.6, kisa: 45 };

/** Kesitteki ana ölçüler: `d` ilk sıradan dışarı doğru uzaklık, `y` yükseklik. */
export const KESIT = {
  alt: { sira: 22, d: 0, y: 1.5, derinlik: 0.75, basamak: 0.4 },
  loca: { d: 16.2, y: 9.9, led: 13.0, tavan: 16.5 },
  loca2: { sira: 2, d: 17.2, y: 10.35, derinlik: 1.5, basamak: 0.45 },
  loca1: { sira: 2, d: 17.2, y: 13.82, derinlik: 1.5, basamak: 0.45 },
  k1907: { sira: 4, d: 16.95, y: 13.82, derinlik: 0.85, basamak: 0.35 },
  ust: { sira: 28, d: 12.5, y: 17.3, derinlik: 0.7, basamak: 0.5 },
  /**
   * Kuzey ve Güney üst katı, fotoğraflardan: Maraton'dakinden bir kat alçakta başlar. LED'i taşıyan alnı alt katın
   * son sıralarının üstüne uzanır; `alinAlt` ile alt kat arasında `boslukD`ye kadar giren karanlık boşluk kalır.
   */
  kaleUst: { sira: 24, d: 14, y: 14.35, derinlik: 0.7, basamak: 0.55, alinAlt: 12.75, boslukD: 21 },
  cephe: { d: 33.4 },
  /**
   * Hava fotoğrafından: açıklık tüm koltukları örter, ana kiriş çatı derinliğinin %58'inde.
   * `ortaD` membranın ikiye bölündüğü hat, `tepe` ana kirişlerin üst kotu.
   */
  cati: { onD: -7.5, onY: 46, sacakD: 35.5, sacakY: 40, ortaD: 17.7, anaD: [15.2, 20.2], tepe: 49.5 },
};

export const KOLTUK_ARALIGI = 0.46;
export const MERDIVEN = 1.15;

/** `X` ve `Z` düz kenarların yarı boyu, `yay` köşe noktasının iki eksendeki oranı. */
function cevre(d: number, y: number, X: number, Z: number, yay: [number, number]): Nokta[] {
  const [dx, dz] = [TRIBUN.onX + d, TRIBUN.onZ + d];
  const [mx, mz] = [X + (dx - X) * yay[0], Z + (dz - Z) * yay[1]];
  return [
    [X, y, dz], [-X, y, dz], [-mx, y, mz], [-dx, y, Z], [-dx, y, -Z], [-mx, y, -mz],
    [-X, y, -dz], [X, y, -dz], [mx, y, -mz], [dx, y, -Z], [dx, y, Z], [mx, y, mz],
  ];
}

// Köşe 37 derecede ikiye bölünür: ayrım çizgisi saha merkezine bakar, kule yanındaki koltuğu kapatmaz.
const KOSE_YAYI: [number, number] = [Math.cos(0.646), Math.sin(0.646)];

/**
 * İlk sıranın `d` metre dışındaki kapalı çevre, 12 köşe. Sahanın ortasından bakınca soldan
 * sağa ilerler ve Maraton'un sol ucundan (+x) başlar. 0, 3, 6 ve 9. kenarlar düz tribünlerdir.
 */
export function halka(d: number, y = 0): Nokta[] {
  // Köşe en az 3,5 m yuvarlanır; dışarı çıktıkça tribün boyu sabit kalır, köşe büyür.
  return cevre(d, y, Math.min(TRIBUN.uzun, TRIBUN.onX + d - 3.5), Math.min(TRIBUN.kisa, TRIBUN.onZ + d - 3.5), KOSE_YAYI);
}

/**
 * Çatının çevresi. Düz kenarlar içten dışa doğrusal uzar, böylece dilimler kırılmaz;
 * uzun kenarda dilim genişliği fotoğraftaki gibi yaklaşık 9 m kalır.
 */
const catiBellek = new Map<string, Nokta[]>();
export function catiHalka(d: number, y = 0): Nokta[] {
  // Çatı ağı aynı çevreyi binlerce kez ister; sonuç değiştirilmeden paylaşılır.
  const anahtar = `${d}|${y}`;
  const kayit = catiBellek.get(anahtar);
  if (kayit) return kayit;
  const { onD, sacakD } = KESIT.cati;
  const t = (d - onD) / (sacakD - onD);
  const h = cevre(d, y, 55.5 + 6.5 * t, 37.5 + 7.5 * t, [0.8, 0.8]);
  catiBellek.set(anahtar, h);
  return h;
}

/** Alt köşedeki açıklık: kale arkasının köşeye bakan ilk `sira` sırası `koltuk` kadar içeride biter. */
export const KOSE_ACIKLIGI = { sira: 10, koltuk: 17 };
export const aciklikKenari = () => TRIBUN.kisa - KOSE_ACIKLIGI.koltuk * KOLTUK_ARALIGI;

/** Maraton ve Fenerium üst katında tribün girişi merdivenin üstündedir: bu sıralarda her blok iki yandan `koltuk` kadar kısalır. */
export const GIRIS = { ilk: 4, son: 8, koltuk: 3 };
/** Kuzey ve Güney üst katında giriş bloğun ortasındadır: ilk `son` sırada `koltuk` kadar yer açılır. */
export const KALE_GIRIS = { son: 5, koltuk: 6 };
/**
 * Maraton Alt E'de, iki adidas logosunun arasında sahaya açılan kapı. Fotoğrafta tribünün yarı boyuna çıkar ve
 * ortanın biraz sağındadır. Blok komşularından geniştir; 35 × 22 - 6 × 11 = 704 koltuk, bilinen toplamı verir.
 */
export const KAPI = { blok: "maraton-alt-e", son: 11, koltuk: 6, solda: 16, sutun: 35 };
/** Kapının üstündeki kulüp armasının merkezi: oyuğun dibindeki duvarın 8 cm önünde. */
export const kapiArmasi = (): Nokta => [
  (KAPI.sutun / 2 - KAPI.solda - KAPI.koltuk / 2) * KOLTUK_ARALIGI, 5.12, TRIBUN.onZ + KAPI.son * KESIT.alt.derinlik - 0.48,
];

export const duzKenar = (kenar: number) => kenar % 3 === 0;
/** Üst katta kulenin durduğu köşe parçası: Maraton ve Fenerium'un uçlarına bitişik. */
export const kuleKenari = (kenar: number) => [1, 5, 7, 11].includes(kenar);

/** Kale arkası ve köşeleri: 2-4 güney, 8-10 kuzey. */
export const kaleKenari = (kenar: number) => [2, 3, 4, 8, 9, 10].includes(kenar);

/** Üst katın ölçüleri tribüne göre değişir. */
export const katKesiti = (b: { kat: "alt" | "loca2" | "loca1" | "k1907" | "ust"; tribun: string }) =>
  b.kat === "ust" && (b.tribun === "kuzey" || b.tribun === "guney") ? KESIT.kaleUst : KESIT[b.kat];

/** LED'in dolaştığı hat: Maraton ve Fenerium'da loca döşemesinin, kale arkasında öne çıkan üst katın alnı. */
export function ledHatti(ileri: number, y: number): Nokta[] {
  const [uzun, kale] = [halka(KESIT.loca.d - ileri, y), halka(KESIT.kaleUst.d - 0.5 - ileri, y)];
  return uzun.map((p, i) => ([0, 1, 6, 7].includes(i) ? p : kale[i]));
}

/** Düz tribünün `d` uzaklığındaki sırasının iki ucu, sahadan bakınca sol ve sağ. */
export function tribunHatti(kenar: number, d: number, y = 0): [Nokta, Nokta] {
  const { onX, onZ, uzun, kisa } = TRIBUN;
  if (kenar === 0) return [[uzun, y, onZ + d], [-uzun, y, onZ + d]];
  if (kenar === 3) return [[-onX - d, y, kisa], [-onX - d, y, -kisa]];
  if (kenar === 6) return [[-uzun, y, -onZ - d], [uzun, y, -onZ - d]];
  return [[onX + d, y, -kisa], [onX + d, y, kisa]];
}

export function ara(a: Nokta, b: Nokta, t: number): Nokta {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

export function uzaklik(a: Nokta, b: Nokta): number {
  return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
}
