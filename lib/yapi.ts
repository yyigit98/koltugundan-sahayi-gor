import { aciklikKenari, ara, catiHalka, duzKenar, GIRIS, halka, KALE_UST_SIRA, KESIT, KOSE_ACIKLIGI, kuleKenari, MERDIVEN, tribunHatti, TRIBUN, uzaklik } from "./halka.ts";
import { sahaYonu, siraBul } from "./koltuk.ts";
import type { Blok, LedSerit, Nokta, Pano, Sira } from "./tipler.ts";

/**
 * Gri kutu yapı: hazır model veya Blender modeli gelene kadar yapının yerini tutar.
 * Three.js'e bağlı değildir; görünürlük testi aynı üçgenleri Node'da kullanır.
 */
/** `dokulu`: köşe başına 1 ise yüzey beton dokusu alır; çelik, cam ve boya almaz. */
export type Ag = { konum: Float32Array; renk: Float32Array; dokulu?: Uint8Array };

type Renk = [number, number, number];
/** sRGB onaltılık rengi, köşe renklerinin beklediği doğrusal uzaya çevirir. */
function onalti(h: number): Renk {
  return [h >> 16, (h >> 8) & 255, h & 255].map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as Renk;
}

export const R = {
  beton: onalti(0x74777b), riht: onalti(0x65686d), basamak: onalti(0xc9ad6c), basamakRiht: onalti(0xa98f54),
  duvar: onalti(0xc3c7cc), betonUst: onalti(0x53575a), rihtUst: onalti(0x45494c), hali: onalti(0x5674a0), camKoyu: onalti(0x1a2027), ekran: onalti(0x5aa544),
  ortu: onalti(0x1c3f92), masa: onalti(0x8b8378), kule: onalti(0x9a9da1), karanlik: onalti(0x20252e), lacivert: onalti(0x12285c),
  cam: onalti(0x2a3a50), kolon: onalti(0xd9dde3), celik: onalti(0xe8ebef),
  membran: onalti(0xe9f0f7), membranVadi: onalti(0x9fb2c6), anaKiris: onalti(0xe3e9ef), sacak: onalti(0x5b636e),
  celikKoyu: onalti(0xa3aab2),
  /** 1'in üstü bilinçli: gölgede de parlak beyaz kalır. */
  isik: [6, 6, 5.6] as Renk,
  panel: onalti(0xcfd5dd), cephe: onalti(0xe2dbc4), cephe2: onalti(0xd8d0b7), tas: onalti(0x4b525c), kapi: onalti(0x6a4c32), kremAcik: onalti(0xefe5c6), krem: onalti(0xe0d2a8),
  zemin: onalti(0x5d6671), pist: onalti(0x80858b), sari: onalti(0xffd21f), korkuluk: onalti(0xd9c67a), tunel: onalti(0x16357f),
  kulube: onalti(0x66717f), kulubeUst: onalti(0xb9c6d2), isitici: onalti(0xf5921e), beyaz: onalti(0xffffff),
};

const BETONLAR = new Set<Renk>([
  R.beton, R.betonUst, R.riht, R.rihtUst, R.basamak, R.basamakRiht, R.duvar, R.kule, R.zemin, R.pist, R.krem, R.kremAcik, R.cephe, R.cephe2, R.tas, R.hali, R.masa, R.ortu,
]);

export class Cizici {
  konum: number[] = [];
  renk: number[] = [];

  dokulu: number[] = [];

  /** `golge`: dört köşenin ışık çarpanı. Köşe diplerindeki kararmayı gölge hesabı olmadan verir. */
  dortgen(a: Nokta, b: Nokta, c: Nokta, d: Nokta, r: Renk, golge?: [number, number, number, number]) {
    this.konum.push(...a, ...b, ...c, ...a, ...c, ...d);
    const doku = BETONLAR.has(r) ? 1 : 0;
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const g = golge ? golge[i] : 1;
      this.renk.push(r[0] * g, r[1] * g, r[2] * g);
      this.dokulu.push(doku);
    }
  }

  /** Halkanın iki seviyesi arasını kapatır. */
  kusak(ic: Nokta[], dis: Nokta[], r: Renk, kenarlar: (kenar: number) => boolean = () => true) {
    ic.forEach((a, i) => {
      if (!kenarlar(i)) return;
      const j = (i + 1) % ic.length;
      this.dortgen(a, ic[j], dis[j], dis[i], r);
    });
  }

  /** Kare kesitli çubuk. */
  cubuk(a: Nokta, b: Nokta, kalinlik: number, r: Renk) {
    const yon = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const boy = Math.hypot(...yon) || 1;
    const [x, y, z] = yon.map((v) => v / boy);
    const dik = Math.abs(y) > 0.95;
    const yatay = Math.hypot(x, z) || 1;
    const u: Nokta = dik ? [1, 0, 0] : [-z / yatay, 0, x / yatay];
    const v: Nokta = [y * u[2] - z * u[1], z * u[0] - x * u[2], x * u[1] - y * u[0]];
    const h = kalinlik / 2;
    const kose = (p: Nokta, su: number, sv: number): Nokta =>
      [0, 1, 2].map((i) => p[i] + (u[i] * su + v[i] * sv) * h) as Nokta;
    const isaret = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    isaret.forEach(([s, t], i) => {
      const [s2, t2] = isaret[(i + 1) % 4];
      this.dortgen(kose(a, s, t), kose(a, s2, t2), kose(b, s2, t2), kose(b, s, t), r);
    });
  }

  bitir(): Ag {
    return { konum: new Float32Array(this.konum), renk: new Float32Array(this.renk), dokulu: new Uint8Array(this.dokulu) };
  }
}

/** Sıranın basamak ön kenarı: koltuk hattından sahaya doğru `ileri` metre. */
export function onKenar(s: Sira, ileri = 0.4): [Nokta, Nokta] {
  const [nx, nz] = sahaYonu(s);
  const kaydir = (p: Nokta): Nokta => [p[0] + nx * ileri, p[1], p[2] + nz * ileri];
  return [kaydir(s.bas), kaydir(s.son)];
}

export const yukselt = (p: Nokta, y: number): Nokta => [p[0], y, p[2]];

/** Sıranın arka kenarı: bir sonraki sıranın ön kenarı. Sonraki sıranın boyu belirgin farklıysa kendi boyunda kalır. */
function arkaKenar(s: Sira, sonraki: Sira | undefined): [Nokta, Nokta] {
  const boy = (x: Sira) => uzaklik(x.bas, x.son);
  return sonraki && Math.abs(boy(sonraki) - boy(s)) < 2 ? onKenar(sonraki) : onKenar(s, -0.35);
}

/** Basamaklar, merdivenler, tribün girişleri ve ön korkuluk. */
export function tribunAgi(bloklar: Blok[]): Ag {
  const c = new Cizici();

  // Loca terasları loca.ts'te kurulur.
  for (const blok of bloklar.filter((b) => b.kat === "alt" || b.kat === "ust")) {
    const [zemin, riht] = blok.kat === "ust" ? [R.betonUst, R.rihtUst] : [R.beton, R.riht];
    blok.siralar.forEach((s, i) => {
      const sonraki = blok.siralar[i + 1];
      const [a, b] = onKenar(s);
      const [d, e] = arkaKenar(s, sonraki).map((p) => yukselt(p, s.bas[1]));
      const ust = sonraki ? sonraki.bas[1] : s.bas[1] + 0.5;
      c.dortgen(a, b, e, d, zemin, [1.08, 1.08, 0.5, 0.5]);
      c.dortgen(d, e, yukselt(e, ust), yukselt(d, ust), riht, [0.5, 0.5, 1.05, 1.05]);
    });
  }

  /** Bloğun `no` numaralı sırasının ucu; `arka` sonraki sıranın ön kenarını, `disari` tribün ucundaki payı verir. */
  const uc = (blok: Blok, no: number, yan: 0 | 1, arka: boolean, disari = 0): Nokta => {
    const s = siraBul(blok, no)!;
    const sonraki = siraBul(blok, no + 1);
    const hat = arka ? arkaKenar(s, sonraki) : onKenar(s);
    const pay = disari / uzaklik(hat[0], hat[1]);
    return yukselt(ara(hat[0], hat[1], yan ? 1 + pay : -pay), s.bas[1]);
  };
  const basamak = (blok: Blok, s: Sira, a: Nokta, b: Nokta, d: Nokta, e: Nokta) => {
    const y = s.bas[1];
    const ust = siraBul(blok, s.no + 1)?.bas[1] ?? y + 0.5;
    const ara1 = y + (ust - y) / 2;
    const [m, n] = [ara(a, yukselt(d, y), 0.5), ara(b, yukselt(e, y), 0.5)];
    c.dortgen(a, b, n, m, R.basamak, [1.05, 1.05, 0.72, 0.72]);
    c.dortgen(m, n, yukselt(n, ara1), yukselt(m, ara1), R.basamakRiht, [0.68, 0.68, 1, 1]);
    c.dortgen(yukselt(m, ara1), yukselt(n, ara1), yukselt(e, ara1), yukselt(d, ara1), R.basamak, [1.05, 1.05, 0.72, 0.72]);
    c.dortgen(yukselt(d, ara1), yukselt(e, ara1), yukselt(e, ust), yukselt(d, ust), R.basamakRiht, [0.68, 0.68, 1, 1]);
  };
  for (const kat of ["alt", "ust"] as const) {
    const sirali = bloklar.filter((b) => b.kat === kat);
    const taban = kat === "alt" ? 0 : KESIT.loca.tavan;
    sirali.forEach((blok, bi) => {
      const komsu = sirali[(bi + 1) % sirali.length];
      const bitisik = (no: number) => bitisikSiralar(blok, komsu, no) !== null;
      for (const s of blok.siralar) {
        if (!bitisik(s.no)) continue;
        const [a, b, d, e] = [uc(blok, s.no, 1, false), uc(komsu, s.no, 0, false), uc(blok, s.no, 1, true), uc(komsu, s.no, 0, true)];
        if (uzaklik(a, b) < 3 || s.no === GIRIS.son) {
          basamak(blok, s, a, b, d, e);
          continue;
        }
        // Tribün girişi: ortada içeri giren kapı, iki yanında yukarı süren dar merdiven.
        const y0 = siraBul(blok, GIRIS.ilk)!.bas[1];
        for (const [t0, t1] of [[0, 0.25], [0.75, 1]]) basamak(blok, s, ara(a, b, t0), ara(a, b, t1), ara(d, e, t0), ara(d, e, t1));
        const [a1, b1, d1, e1] = [ara(a, b, 0.25), ara(a, b, 0.75), ara(d, e, 0.25), ara(d, e, 0.75)];
        c.dortgen(yukselt(a1, y0), yukselt(b1, y0), yukselt(e1, y0), yukselt(d1, y0), R.zemin);
        const ust = siraBul(blok, s.no + 1)!.bas[1];
        for (const [p, q] of [[a1, d1], [b1, e1]]) {
          c.dortgen(yukselt(p, y0), yukselt(q, y0), yukselt(q, ust + 0.8), yukselt(p, s.bas[1] + 0.8), R.krem);
          c.cubuk(yukselt(p, s.bas[1] + 0.8), yukselt(q, ust + 0.8), 0.12, R.kremAcik);
        }
        if (s.no === GIRIS.son - 1) {
          c.dortgen(yukselt(d1, y0), yukselt(e1, y0), yukselt(e1, ust - 0.05), yukselt(d1, ust - 0.05), R.karanlik);
          c.dortgen(yukselt(d1, ust - 0.05), yukselt(e1, ust - 0.05), yukselt(e1, ust + 0.8), yukselt(d1, ust + 0.8), R.krem);
          c.cubuk(yukselt(d1, ust + 0.8), yukselt(e1, ust + 0.8), 0.12, R.kremAcik);
        }
      }
      // Yanında blok olmayan sıralarda yarım merdiven ve korkuluk boyunda beyaz yan duvar.
      for (const [b, yan] of [[blok, 1], [komsu, 0]] as const) {
        for (const s of b.siralar.filter((x) => !bitisik(x.no))) {
          const [p, q] = [uc(b, s.no, yan, false, MERDIVEN / 2), uc(b, s.no, yan, true, MERDIVEN / 2)];
          const [ic, icArka] = [uc(b, s.no, yan, false), uc(b, s.no, yan, true)];
          if (yan) basamak(b, s, ic, p, icArka, q);
          else basamak(b, s, p, ic, q, icArka);
          const [y0, y1] = [s.bas[1] + 0.9, (siraBul(b, s.no + 1)?.bas[1] ?? s.bas[1]) + 0.9];
          c.dortgen(yukselt(p, taban), yukselt(q, taban), yukselt(q, y1), yukselt(p, y0), R.duvar);
          c.cubuk(yukselt(p, y0), yukselt(q, y1), 0.22, R.kolon);
        }
      }
    });
  }

  koseAcikliklari(c, bloklar.filter((b) => b.kat === "alt"));

  const { alt } = KESIT;
  for (const [p, q] of onHatlar(alt.d - 0.4)) c.dortgen(p, q, yukselt(q, alt.y), yukselt(p, alt.y), R.lacivert);
  const [dis, ic] = [onHatlar(alt.d - 0.75), onHatlar(alt.d - 0.4)];
  dis.forEach(([p, q], i) => {
    c.dortgen(p, q, yukselt(q, alt.y), yukselt(p, alt.y), R.duvar);
    c.dortgen(yukselt(p, alt.y), yukselt(q, alt.y), yukselt(ic[i][1], alt.y), yukselt(ic[i][0], alt.y), R.riht);
  });
  // Çim ile tribün arasındaki sert zemin.
  c.kusak(halka(-9, 0), halka(alt.d - 0.75, 0), R.pist);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const [x0, x1, z0, z1] = [sx * 60, sx * 84, sz * (aciklikKenari() - 1), sz * 62];
    c.dortgen([x0, 0.01, z0], [x1, 0.01, z0], [x1, 0.01, z1], [x0, 0.01, z1], R.pist);
  }
  return c.bitir();
}

/** İki blokta da `no` numaralı sıra varsa ve aralarında yalnızca merdiven veya tribün girişi kalıyorsa o iki sıra. */
export function bitisikSiralar(blok: Blok, komsu: Blok, no: number): [Sira, Sira] | null {
  const [s, k] = [siraBul(blok, no), siraBul(komsu, no)];
  return s && k && uzaklik(s.son, k.bas) < 6.5 ? [s, k] : null;
}

/** Dört tribünün ön hattı; kale arkaları köşe açıklığında biter. */
export function onHatlar(d: number): [Nokta, Nokta][] {
  return [0, 3, 6, 9].map((k) => {
    const [p, q] = tribunHatti(k, d);
    if (k % 6 === 0) return [p, q];
    const t = (TRIBUN.kisa - aciklikKenari()) / uzaklik(p, q);
    return [ara(p, q, t), ara(p, q, 1 - t)];
  });
}

/** Alt köşelerin önündeki açıklık: geride gri duvar, üstünde krem yürüyüş yolu, yanda krem merdiven. */
function koseAcikliklari(c: Cizici, alt: Blok[]) {
  const ilkUst = KOSE_ACIKLIGI.sira + 1;
  const duvar = (p: Nokta, q: Nokta, y: number) => {
    c.dortgen(yukselt(p, 0), yukselt(q, 0), yukselt(q, y - 0.55), yukselt(p, y - 0.55), R.duvar);
    c.dortgen(yukselt(p, y - 0.55), yukselt(q, y - 0.55), yukselt(q, y + 0.7), yukselt(p, y + 0.7), R.krem);
    c.cubuk(yukselt(p, y + 0.7), yukselt(q, y + 0.7), 0.1, R.kolon);
  };
  for (const blok of alt) {
    const ust = siraBul(blok, ilkUst)!;
    const ilk = blok.siralar[0];
    const y = ust.bas[1];
    const [e, f] = onKenar(ust, 0.42);
    const pay = MERDIVEN / 2 / uzaklik(e, f);
    if (ilk.no > 1) {
      duvar(ara(e, f, -1.9 * pay), ara(e, f, 1 + 1.9 * pay), y);
      // Köşe bloğu düz, loca hattı kırıktır; aradaki üçgen sahanlık.
      const son = blok.siralar[blok.siralar.length - 1];
      const [r, t] = onKenar(son, -0.35).map((n) => yukselt(n, KESIT.loca2.y));
      const cevre = halka(KESIT.loca.d + 0.3, KESIT.loca2.y);
      const orta = cevre.reduce((x, n) => (uzaklik(n, ara(r, t, 0.5)) < uzaklik(x, ara(r, t, 0.5)) ? n : x));
      c.dortgen(ara(r, t, -0.06), ara(r, t, 1.06), orta, orta, R.beton);
      // Servis kapısı.
      const [g, h] = onKenar(ust, 0.48);
      if (uzaklik(g, h) > 4.4) {
        const k = (t: number, yy: number) => yukselt(ara(g, h, t), yy);
        c.dortgen(k(0.3, 0), k(0.75, 0), k(0.75, 3), k(0.3, 3), R.karanlik);
        c.dortgen(k(0.36, 3.4), k(0.69, 3.4), k(0.69, 3.9), k(0.36, 3.9), R.lacivert);
      }
      continue;
    }
    if (uzaklik(ust.bas, ust.son) - uzaklik(ilk.bas, ilk.son) < 2) continue;
    // Kesik blok: açıklık hangi uçtaysa duvar ve krem merdiven o yanda.
    const solda = uzaklik(ilk.bas, ust.bas) > uzaklik(ilk.son, ust.son);
    const kesik = 1 - uzaklik(ilk.bas, ilk.son) / uzaklik(ust.bas, ust.son);
    const t = kesik - pay;
    duvar(solda ? ara(e, f, -pay) : ara(e, f, 1 - t), solda ? ara(e, f, t) : ara(e, f, 1 + pay), y);
    const [nx, nz] = sahaYonu(ilk);
    const G = 3.2;
    const boy = uzaklik(ilk.bas, ilk.son);
    const kenar = (s: Sira, uzak: number): Nokta => {
      const o = (MERDIVEN / 2 + uzak) / boy;
      return ara(s.bas, s.son, solda ? -o : 1 + o);
    };
    const [n, y0] = [KOSE_ACIKLIGI.sira * 2, 0.02];
    const [on, arka] = [-0.4, 7.1];
    for (let i = 0; i < n; i++) {
      const [d0, d1] = [on + ((arka - on) * i) / n, on + ((arka - on) * (i + 1)) / n];
      const [h0, h1] = [y0 + (y * i) / n, y0 + (y * (i + 1)) / n];
      const nokta = (u: number, dd: number, h: number): Nokta => { const p = kenar(ilk, u); return [p[0] - nx * dd, h, p[2] - nz * dd]; };
      c.dortgen(nokta(0, d0, h0), nokta(G, d0, h0), nokta(G, d0, h1), nokta(0, d0, h1), R.basamakRiht);
      c.dortgen(nokta(0, d0, h1), nokta(G, d0, h1), nokta(G, d1, h1), nokta(0, d1, h1), R.krem);
      c.dortgen(nokta(G, d0, 0), nokta(G, d1, 0), nokta(G, d1, h1), nokta(G, d0, h1), R.krem);
      if (i % 4 === 0) for (const u of [0.15, G - 0.1]) c.cubuk(nokta(u, d0, h1), nokta(u, d0, h1 + 0.95), 0.05, R.sari);
      if (i === 0) for (const u of [0.15, G - 0.1]) c.cubuk(nokta(u, on, h1 + 0.95), nokta(u, arka, y + 0.95), 0.05, R.sari);
    }
  }
}

/** Köşe kulesinin sahaya dönük yüzü: afiş ve skorbord buraya asılır. */
export function kuleYuzu(kose: number): [Nokta, Nokta] {
  // Çevre sırasıyla: güney-Maraton, güney-Fenerium, kuzey-Fenerium, kuzey-Maraton.
  const kenar = [1, 5, 7, 11][kose];
  const h = halka(KULE_D - 0.5);
  const [p, q] = [h[kenar], h[(kenar + 1) % 12]];
  const yari = 3.55 / uzaklik(p, q);
  return [ara(p, q, 0.5 - yari), ara(p, q, 0.5 + yari)];
}
/** Kule arkada durur ki yanındaki sıraların görüşünü kesmesin. */
const KULE_D = 27.5;

/** Loca katı, üst tribün alnı, ve dış cephe. */
export function ustYapiAgi(): Ag {
  const c = new Cizici();
  const { loca, ust, cephe } = KESIT;
  const d = loca.d;
  const ustVar = (kenar: number) => !kuleKenari(kenar);

  // Loca döşemesinin alnı: LED buraya takılır. Teraslar ve kale arkası duvarı loca.ts'te.
  c.kusak(halka(d, loca.y - 0.6), halka(d, KESIT.loca2.y), R.kolon);
  c.kusak(halka(d + 0.3, loca.y - 0.6), halka(d + 0.3, loca.led), R.duvar, kuleKenari);
  c.kusak(halka(d, loca.led), halka(d, loca.led + 0.8), R.karanlik);
  c.kusak(halka(ust.d - 0.5, loca.tavan), halka(d + 0.4, loca.tavan), R.kolon, ustVar);
  c.kusak(halka(ust.d - 0.5, loca.tavan), halka(ust.d - 0.5, ust.y + 0.65), R.lacivert, ustVar);
  c.kusak(halka(ust.d - 0.5, ust.y + 0.65), halka(ust.d - 0.4, ust.y + 0.65), R.kolon, ustVar);
  // Alnın üstünde ısıtıcılar ve sarı kutular.
  const alin = halka(ust.d - 0.66, ust.y + 0.48);
  alin.forEach((p, i) => {
    if (kuleKenari(i)) return;
    const q = alin[(i + 1) % 12];
    const adet = Math.round(uzaklik(p, q) / 3);
    for (let k = 0; k < adet; k++) c.cubuk(ara(p, q, (k + 0.35) / adet), ara(p, q, (k + 0.65) / adet), 0.2, k % 2 ? R.sari : R.isitici);
  });
  // Maraton ve Fenerium'un uçlarıyla kale arkası arasında alçak teras, arkasında dar kule.
  const arkaKot = ust.y + ust.sira * ust.basamak;
  const arkaHat = ust.d + ust.sira * ust.derinlik - 0.05;
  const [k0, k1] = [loca.led + 0.8, 38];
  c.kusak(halka(d, k0), halka(arkaHat, k0), R.beton, kuleKenari);
  for (let i = 0; i < 4; i++) {
    const [p, q] = kuleYuzu(i);
    const boy = uzaklik(p, q);
    const [a, b] = [ara(p, q, -0.7 / boy), ara(p, q, 1 + 0.7 / boy)];
    const geri = (x: Nokta, m: number): Nokta => [x[0] + ((q[2] - p[2]) / boy) * m, x[1], x[2] - ((q[0] - p[0]) / boy) * m];
    const kose = [geri(a, 0.5), geri(b, 0.5), geri(b, 5), geri(a, 5)];
    kose.forEach((u, k) => {
      const v = kose[(k + 1) % 4];
      c.dortgen(yukselt(u, k0), yukselt(v, k0), yukselt(v, k1), yukselt(u, k1), R.kule);
    });
    c.dortgen(yukselt(kose[0], k1), yukselt(kose[1], k1), yukselt(kose[2], k1), yukselt(kose[3], k1), R.kule);
  }
  for (const v of [0, 1, 2, 5, 6, 7, 8, 11]) {
    const [p, r] = [halka(d)[v], halka(arkaHat)[v]];
    // Loca katının yan duvarı.
    c.dortgen(yukselt(p, loca.y - 0.6), yukselt(r, loca.y - 0.6), yukselt(r, loca.tavan), yukselt(p, loca.tavan), R.duvar);
  }
  c.kusak(halka(arkaHat, k0), halka(arkaHat, arkaKot + 1.2), R.duvar, kuleKenari);

  // Üst tribünün arka duvarı ve dış cephe.
  const arkaD = ust.d + ust.sira * ust.derinlik - 0.05;
  const arkaY = ust.y + ust.sira * ust.basamak;
  c.kusak(halka(arkaD, arkaY - 3), halka(arkaD, arkaY + 1.2), R.duvar);
  // Kale arkasında son sıranın gerisinde geniş sahanlık kalır.
  const kaleY = ust.y + KALE_UST_SIRA * ust.basamak;
  c.kusak(halka(ust.d + KALE_UST_SIRA * ust.derinlik - 0.05, kaleY), halka(arkaD, kaleY), R.betonUst, (k) => ustVar(k) && k % 6 !== 0);
  c.kusak(halka(arkaD, arkaY + 1.2), halka(cephe.d, arkaY + 1.2), R.riht);
  const [taban, tepe] = [halka(cephe.d, 0), halka(cephe.d, 0)];
  taban.forEach((p, i) => {
    const q = taban[(i + 1) % 12];
    const adet = Math.round(Math.hypot(q[0] - p[0], q[2] - p[2]) / 5);
    for (let k = 0; k < adet; k++) {
      const [a, b] = [ara(p, q, k / adet), ara(tepe[i], tepe[(i + 1) % 12], (k + 1) / adet)];
      const t = (oran: number, y: number) => yukselt(ara(a, b, oran), y);
      c.dortgen(t(0, 0), t(1, 0), t(1, 5), t(0, 5), R.tas);
      c.dortgen(t(0, 5), t(1, 5), t(1, cephe.ust), t(0, cephe.ust), k % 2 ? R.cephe : R.cephe2);
      // Kapılar, pencere sıraları ve kat silmeleri; yüzeyden 25 cm dışarıda.
      const cikik = halka(cephe.d + 0.25, 0);
      const [p1, q1] = [cikik[i], cikik[(i + 1) % 12]];
      const u = (oran: number, y: number) => yukselt(ara(p1, q1, (k + oran) / adet), y);
      if (k % 3 === 1) c.dortgen(u(0.15, 0), u(0.85, 0), u(0.85, 3.6), u(0.15, 3.6), R.karanlik);
      for (const y of [8, 14, 20]) if ((k + y / 2) % 4) c.dortgen(u(0.2, y), u(0.8, y), u(0.8, y + 2), u(0.2, y + 2), R.cam);
      for (const y of [5, 12, 18, 24]) c.dortgen(u(0, y), u(1, y), u(1, y + 0.35), u(0, y + 0.35), R.kolon);
      c.dortgen(u(0, 29), u(1, 29), u(1, 31), u(0, 31), R.lacivert);
    }
  });

  return c.bitir();
}

/** Çatı yüzeyinin `d` uzaklığındaki kotu. */
export function catiKotu(d: number): number {
  const { onD, onY, sacakD, sacakY } = KESIT.cati;
  return onY + ((sacakY - onY) * (d - onD)) / (sacakD - onD);
}

/** Çatı dilimlerinin sınırları: uzun kenarda 13 (her dilime bir harf), kale arkasında 9, köşede 2 + 2. */
export function catiDilimleri(): { kenar: number; t0: number; t1: number }[] {
  return Array.from({ length: 12 }, (_, kenar) => kenar).flatMap((kenar) => {
    const n = !duzKenar(kenar) ? 2 : kenar % 6 ? 9 : 13;
    return Array.from({ length: n }, (_, i) => ({ kenar, t0: i / n, t1: (i + 1) / n }));
  });
}

export const halkada = (d: number, y: number, kenar: number, t: number): Nokta => {
  const h = catiHalka(d, y);
  return ara(h[kenar], h[(kenar + 1) % 12], t);
};

/** Örtüyü taşıyan çelik: radyal makaslar, dört çift ana kiriş, kolonlar ve projektörler. */
export function catiKirisAgi(): Ag {
  const c = new Cizici();
  const { onD, onY, sacakD, sacakY, anaD, tepe } = KESIT.cati;
  const dilimler = catiDilimleri();
  c.kusak(catiHalka(onD, onY - 0.9), catiHalka(onD, onY + 0.1), R.celik);
  c.kusak(catiHalka(sacakD, sacakY - 1), catiHalka(sacakD, sacakY + 0.1), R.celik);

  // Radyal makas: üst başlık örtünün altında, alt başlık ortada derinleşen bir yay.
  const BOLME = 8;
  for (const { kenar, t0 } of dilimler) {
    const ust: Nokta[] = [], alt: Nokta[] = [];
    for (let i = 0; i <= BOLME; i++) {
      const s = i / BOLME;
      const d = onD + (KESIT.cephe.d - onD) * s;
      ust.push(halkada(d, catiKotu(d) - 0.15, kenar, t0));
      alt.push(halkada(d, catiKotu(d) - 1 - 6 * s * (1 - s), kenar, t0));
    }
    for (let i = 0; i < BOLME; i++) {
      c.cubuk(ust[i], ust[i + 1], 0.24, R.celik);
      c.cubuk(alt[i], alt[i + 1], 0.24, R.celik);
      c.cubuk(i % 2 ? alt[i] : ust[i], i % 2 ? ust[i + 1] : alt[i + 1], 0.14, R.celik);
    }
    const taban = KESIT.ust.y + KESIT.ust.sira * KESIT.ust.basamak + 1.2;
    c.cubuk(halkada(KESIT.cephe.d - 1, taban, kenar, t0), halkada(KESIT.cephe.d - 1, catiKotu(KESIT.cephe.d - 1) - 0.5, kenar, t0), 0.5, R.celik);
  }

  // Projektör hattı: iç kenarın hemen gerisinde, sahaya dönük.
  const hatD = onD + 2.5;
  const hatY = catiKotu(hatD) - 2.6;
  const hat = catiHalka(hatD, hatY);
  hat.forEach((p, i) => c.cubuk(p, hat[(i + 1) % 12], 0.3, R.celikKoyu));
  for (const { kenar, t0, t1 } of dilimler) {
    c.cubuk(halkada(hatD, hatY, kenar, t0), halkada(hatD, catiKotu(hatD) - 0.2, kenar, t0), 0.14, R.celik);
    for (const o of [0.3, 0.7]) {
      const [a, b] = [o - 0.09, o + 0.09].map((x) => halkada(hatD - 0.35, hatY - 0.1, kenar, t0 + (t1 - t0) * x));
      c.cubuk(a, b, 0.55, R.isik);
    }
  }

  // Köşelerdeki çapraz sırt kirişleri: düz kenarların bittiği sekiz hatta.
  for (const kose of [0, 1, 3, 4, 6, 7, 9, 10]) {
    const nokta = (o: number, h: number): Nokta => {
      const d = onD + 1 + (sacakD - onD - 2) * o;
      return catiHalka(d, catiKotu(d) + h)[kose];
    };
    const N = 9;
    for (let i = 0; i < N; i++) {
      c.cubuk(nokta(i / N, 0.35), nokta((i + 1) / N, 0.35), 0.4, R.celik);
      c.cubuk(nokta(i / N, i ? 2.2 : 0.5), nokta((i + 1) / N, i + 1 < N ? 2.2 : 0.5), 0.35, R.celik);
      c.cubuk(nokta(i / N, i ? 2.2 : 0.5), nokta((i + 1) / N, 0.35), 0.2, R.celik);
    }
  }

  // Dört tribünün üstündeki çift ana kiriş; uçları çatıya eğik ayaklarla iner.
  for (const kenar of [0, 3, 6, 9]) {
    const cift = anaD.map((d) => {
      const h = catiHalka(d);
      const [p, q] = [h[kenar], h[kenar + 1]];
      const pay = 10 / uzaklik(p, q);
      const [bas, son] = [ara(p, q, -pay), ara(p, q, 1 + pay)];
      const [altY, n] = [catiKotu(d) + 1.6, Math.round(uzaklik(bas, son) / 6.5)];
      const altta = (t: number) => yukselt(ara(bas, son, t), altY);
      const ustte = (t: number) => yukselt(ara(bas, son, t), tepe - 0.3);
      c.cubuk(altta(0), altta(1), 0.55, R.anaKiris);
      c.cubuk(ustte(0), ustte(1), 0.65, R.anaKiris);
      for (let i = 0; i < n; i++) {
        const o = (i + 0.5) / n;
        c.cubuk(altta(i / n), ustte(o), 0.32, R.anaKiris);
        c.cubuk(ustte(o), altta((i + 1) / n), 0.32, R.anaKiris);
      }
      for (const [t, dis] of [[0, -0.05], [1, 1.05]]) c.cubuk(ustte(t), yukselt(ara(bas, son, dis), catiKotu(d) - 0.5), 0.6, R.anaKiris);
      return { ustte, n };
    });
    for (let i = 0; i <= cift[0].n; i++) {
      const t = i / cift[0].n;
      c.cubuk(cift[0].ustte(t), cift[1].ustte(t), 0.25, R.anaKiris);
    }
  }
  return c.bitir();
}

/** Çizilecek panolar: görseli olmayan pano hiç kurulmaz. */
export function etkinPanolar(panolar: Pano[]): (Pano & { gorsel: string })[] {
  return panolar.filter((p): p is Pano & { gorsel: string } => p.aktif && p.gorsel !== null);
}

/** Pano yüzleri; sol kenar sahadan bakınca solda, böylece yazı düz okunur. */
export function panoYuzleri(panolar: Pano[]) {
  const konum: number[] = [], uv: number[] = [], sira: number[] = [];
  panolar.forEach((p, i) => {
    const [u0, u1] = p.kesit ?? [0, 1];
    const boy = Math.hypot(p.sag[0] - p.sol[0], p.sag[2] - p.sol[2]);
    // Sol ve sağ sahadan bakışa göredir; dışarısı (dz, -dx) yönünde kalır.
    const e = (p.egim ?? 0) / boy;
    const [ex, ez] = [(p.sag[2] - p.sol[2]) * e, -(p.sag[0] - p.sol[0]) * e];
    const ust = (q: Nokta): Nokta => [q[0] + ex, q[1] + p.yukseklik, q[2] + ez];
    konum.push(...p.sol, ...p.sag, ...ust(p.sag), ...ust(p.sol));
    uv.push(u0, 0, u1, 0, u1, 1, u0, 1);
    const a = i * 4;
    sira.push(a, a + 1, a + 2, a, a + 2, a + 3);
  });
  return { konum, uv, sira };
}

/** Panoların arkasındaki kasa ve ayaklar. */
export function panoCerceveAgi(panolar: Pano[]): Ag {
  const c = new Cizici();
  for (const p of panolar) {
    if (p.asili) continue;
    if (p.bayrak) {
      c.cubuk(yukselt(p.sol, p.sol[1] - 1), yukselt(p.sol, p.sol[1] + p.yukseklik + 0.15), 0.08, R.kolon);
      continue;
    }
    const boy = Math.hypot(p.sag[0] - p.sol[0], p.sag[2] - p.sol[2]);
    // Sahadan dışarı doğru birim yön.
    const n = [-(p.sag[2] - p.sol[2]) / boy, (p.sag[0] - p.sol[0]) / boy];
    const yon = n[0] * p.sol[0] + n[1] * p.sol[2] > 0 ? 1 : -1;
    const geri = (q: Nokta, m: number, y: number): Nokta => [q[0] + n[0] * yon * m, y, q[2] + n[1] * yon * m];
    const pay = 0.18 / boy;
    const [a, b] = [ara(p.sol, p.sag, -pay), ara(p.sol, p.sag, 1 + pay)];
    const [y0, y1] = [p.sol[1] - 0.18, p.sol[1] + p.yukseklik + 0.18];
    const on = [geri(a, 0.06, y0), geri(b, 0.06, y0), geri(b, 0.06, y1), geri(a, 0.06, y1)];
    const arka = [geri(a, 0.4, y0), geri(b, 0.4, y0), geri(b, 0.4, y1), geri(a, 0.4, y1)];
    c.dortgen(on[0], on[1], on[2], on[3], R.karanlik);
    c.dortgen(arka[0], arka[1], arka[2], arka[3], R.karanlik);
    for (let i = 0; i < 4; i++) c.dortgen(on[i], on[(i + 1) % 4], arka[(i + 1) % 4], arka[i], R.karanlik);
    if (p.dikme) {
      const adet = Math.round(boy / p.dikme);
      for (let i = 0; i <= adet; i++) {
        const q = ara(p.sol, p.sag, i / adet);
        c.cubuk(geri(q, -0.14, y0 - 0.25), geri(q, -0.14, y1 + 0.35), 0.13, R.karanlik);
      }
      continue;
    }
    // İnce bantlar duvara oturur, ayağı olmaz.
    if (p.yukseklik > 2) for (const t of [0.15, 0.5, 0.85]) {
      const q = ara(p.sol, p.sag, t);
      c.cubuk(geri(q, 0.55, y0 - 1.2), geri(q, 0.55, y1 + 0.8), 0.22, R.celik);
    }
  }
  return c.bitir();
}

/** Tıklama yüzeyleri: her dörtgen iki üçgen; `bloklar[i]`, i. dörtgenin blok sırasıdır. */
export function carpismaAgi(bloklar: Blok[]): Ag & { bloklar: number[] } {
  const c = new Cizici();
  const sahip: number[] = [];
  bloklar.forEach((b, i) => blokYuzeyleri(b).forEach((y) => { c.dortgen(...y, R.beyaz); sahip.push(i); }));
  return { ...c.bitir(), bloklar: sahip };
}

/** Bloğu örten eğimli dörtgenler: sıra boyu belirgin değişen blokta iki, diğerlerinde bir tane. */
export function blokYuzeyleri(b: Blok, yukari = 0.5): [Nokta, Nokta, Nokta, Nokta][] {
  const kaldir = (p: Nokta): Nokta => [p[0], p[1] + yukari, p[2]];
  const boy = (s: Sira) => uzaklik(s.bas, s.son);
  const bol = b.siralar.findIndex((s, i) => i > 0 && boy(s) - boy(b.siralar[i - 1]) > 4);
  const parcalar = bol < 0 ? [b.siralar] : [b.siralar.slice(0, bol), b.siralar.slice(bol)];
  return parcalar.map((l) => {
    const [ilk, son] = [onKenar(l[0]), onKenar(l[l.length - 1], -0.35)];
    return [kaldir(ilk[0]), kaldir(ilk[1]), kaldir(son[1]), kaldir(son[0])];
  });
}

/** Yerde duran LED panoların kasası: koyu ön yüz, arka kapak ve eğik destekler. */
export function ledKasaAgi(seritler: LedSerit[]): Ag {
  const c = new Cizici();
  for (const s of seritler.filter((x) => x.aktif && x.kasa)) {
    const yol = s.kapali ? [...s.yol, s.yol[0]] : s.yol;
    for (let i = 1; i < yol.length; i++) {
      const [p, q] = [yol[i - 1], yol[i]];
      const boy = uzaklik(p, q);
      // Yol soldan sağa ilerlediği için dışarısı hep aynı yandadır.
      const n = [(q[2] - p[2]) / boy, -(q[0] - p[0]) / boy];
      const yon = n[0] * (p[0] + q[0]) + n[1] * (p[2] + q[2]) > 0 ? 1 : -1;
      const geri = (a: Nokta, m: number, y: number): Nokta => [a[0] + n[0] * yon * m, y, a[2] + n[1] * yon * m];
      const [y0, y1] = [0.05, p[1] + s.yukseklik + 0.05];
      const on = [geri(p, 0.03, y0), geri(q, 0.03, y0), geri(q, 0.03, y1), geri(p, 0.03, y1)];
      const arka = [geri(p, 0.18, y0), geri(q, 0.18, y0), geri(q, 0.18, y1), geri(p, 0.18, y1)];
      c.dortgen(on[0], on[1], on[2], on[3], R.karanlik);
      c.dortgen(arka[0], arka[1], arka[2], arka[3], R.sacak);
      for (let k = 0; k < 4; k++) c.dortgen(on[k], on[(k + 1) % 4], arka[(k + 1) % 4], arka[k], R.sacak);
      const adet = Math.round(boy / 3);
      for (let k = 0; k < adet; k++) {
        const o = ara(p, q, (k + 0.5) / adet);
        c.cubuk(geri(o, 0.18, y1 - 0.15), geri(o, 0.7, 0.05), 0.06, R.celikKoyu);
      }
    }
  }
  return c.bitir();
}

/** 4096 piksellik görselin 200 piksel/metre ile kapladığı uzunluk. */
export const KARO = 20.48;

/** Tekrar sayısı tama yuvarlanır; dikişte veya uçta yarım görsel kalmaz. */
export function ledSeridi(serit: LedSerit) {
  const yol = serit.kapali ? [...serit.yol, serit.yol[0]] : serit.yol;
  const uzunluk = yol.reduce((t, p, i) => (i ? t + Math.hypot(...p.map((v, j) => v - yol[i - 1][j])) : 0), 0);
  const karo = uzunluk / Math.max(1, Math.round(uzunluk / KARO));
  const konum: number[] = [], uv: number[] = [], sira: number[] = [];
  let m = 0;
  yol.forEach((p, i) => {
    if (i) m += Math.hypot(...p.map((v, j) => v - yol[i - 1][j]));
    konum.push(...p, p[0], p[1] + serit.yukseklik, p[2]);
    uv.push(m / karo, 0, m / karo, 1);
    if (i) {
      const a = 2 * i - 2;
      sira.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  });
  return { konum, uv, sira, uzunluk };
}
