import type { Blok, Desen, RenkAdi, Sira } from "./tipler.ts";

/** 5 piksel genişliğinde harfler; ilk 7 satır gövde, son 2 satır çengel. */
const HARFLER: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
  Ç: ["01111", "10000", "10000", "10000", "10000", "10000", "01111", "00100", "01100"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  N: ["10001", "11001", "11001", "10101", "10011", "10011", "10001"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  " ": ["00000"],
};

/** İki koltuk kalınlığında, 6 koltuk × 11 sıra harfler. */
const KALIN: Record<string, string> = {
  S: "111111 111111 110000 110000 111111 111111 000011 000011 000011 111111 111111",
  P: "111111 111111 110011 110011 110011 111111 111111 110000 110000 110000 110000",
  O: "111111 111111 110011 110011 110011 110011 110011 110011 110011 111111 111111",
  R: "111111 111111 110011 110011 110011 111111 111110 110110 110011 110011 110011",
  T: "111111 111111 001100 001100 001100 001100 001100 001100 001100 001100 001100",
};
const kalinYazi = (metin: string) => Array.from({ length: 11 }, (_, i) => [...metin].map((h) => KALIN[h].split(" ")[i]).join("0"));

/** Üç eğik çubuk: 3, 6 ve 9 sıra; her sırada bir koltuk sola kayar, tepeleri eğik kesiktir. */
const ucCubuk = Array.from({ length: 9 }, (_, i) => {
  const y = 8 - i;
  return Array.from({ length: 25 }, (_, x) => [3, 6, 9].some((boy, c) => {
    const sag = c * 9 + 6 - y;
    return y < boy && x <= sag && x > sag - Math.min(7, 3 + 2 * (boy - 1 - y));
  }) ? "1" : "0").join("");
});

/** Koltuk koltuk kalıplar, yukarıdan aşağı; 1 boyalı koltuktur. Tribün fotoğrafından sayıldı. */
export const KALIPLAR: Record<string, string[]> = { adidas: ucCubuk, spor: kalinYazi("SPOR"), toto: kalinYazi("TOTO") };

/** Harfler merdivene taşmaz: her bloğa iki harf sığar, her harf 12 koltuk genişliğindedir. */
export const BLOKTA_HARF = 2;
const KOLTUK_SUTUNU = 28;
const HARF_BASI = [1, 15];
/** Harfin 5 pikselinin koltuk sütunlarına dağılımı: 3 + 2 + 2 + 2 + 3. */
const SUTUN_PIKSELI = [0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 4];
const SIRA_PIKSELI = 2;

export function desenDesteklenir(metin: string): boolean {
  return [...metin].every((h) => h in HARFLER);
}

/** Koltuğun rengi: blok zemini veya o noktadan geçen yazının rengi. */
export function koltukRengi(blok: Blok, desen: Desen | undefined, sira: Sira, koltuk: number): RenkAdi {
  if (!desen) return blok.renk;
  const blokSirasi = desen.bloklar.indexOf(blok.id);
  if (blokSirasi < 0) return blok.renk;
  if (desen.kaliplar) {
    const kalip = KALIPLAR[desen.kaliplar[blokSirasi]];
    const x = koltuk - sira.ilkKoltuk - Math.floor((sira.adet - kalip[0].length) / 2);
    return kalip[desen.tabanSira + kalip.length - 1 - sira.no]?.[x] === "1" ? desen.renk : blok.renk;
  }
  // Tribün girişinde iki uçtan eşit kısalan sırada numara 1'den başlar; sütun kayar.
  const sutun = koltuk - sira.ilkKoltuk + (KOLTUK_SUTUNU - sira.adet) / 2;
  const no = sutun < HARF_BASI[1] ? 0 : 1;
  const piksel = SUTUN_PIKSELI[sutun - HARF_BASI[no]];
  if (piksel === undefined) return blok.renk;
  const harf = HARFLER[[...desen.metin][blokSirasi * BLOKTA_HARF + no]];
  const satir = 6 - Math.floor((sira.no - desen.tabanSira) / SIRA_PIKSELI);
  return harf?.[satir]?.[piksel] === "1" ? desen.renk : blok.renk;
}
