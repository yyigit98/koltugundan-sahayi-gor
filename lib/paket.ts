import type { Blok, Bosluk, Nokta, Sira, StadyumVerisi } from "./tipler.ts";

/**
 * Koltuk verisinin tarayıcıya giden sıkı hâli. Aynı düzende ilerleyen ardışık sıralar tek parçada
 * tutulur; aradakiler doğrusal hesaplanır. Kaynak hep data/bloklar.2026-27.json dosyasıdır.
 */
type Parca = [no0: number, no1: number, ilkKoltuk: number, adet: number, uclar: number[], bosluk: Bosluk[] | 0];
type PaketBlok = Omit<Blok, "siralar"> & { p: Parca[] };
export type Paket = Omit<StadyumVerisi, "bloklar"> & { bloklar: PaketBlok[] };

/** Paketlenen konumun kaynaktan en fazla sapması, metre. */
export const SAPMA = 0.011;

const uclar = (s: Sira) => [...s.bas, ...s.son];

function sigar(l: Sira[]): boolean {
  const [a, b] = [uclar(l[0]), uclar(l[l.length - 1])];
  return l.every((s, i) => s.no === l[0].no + i && uclar(s).every((v, k) => Math.abs(a[k] + ((b[k] - a[k]) * i) / Math.max(1, l.length - 1) - v) <= SAPMA));
}

export function paketle(veri: StadyumVerisi): Paket {
  return { ...veri, bloklar: veri.bloklar.map(({ siralar, ...b }) => {
    const p: Parca[] = [];
    for (let i = 0; i < siralar.length;) {
      const s = siralar[i];
      const ayni = (x: Sira | undefined) => x && x.adet === s.adet && x.ilkKoltuk === s.ilkKoltuk && JSON.stringify(x.bosluklar) === JSON.stringify(s.bosluklar);
      let j = i;
      while (ayni(siralar[j + 1]) && sigar(siralar.slice(i, j + 2))) j++;
      p.push([s.no, siralar[j].no, s.ilkKoltuk, s.adet, [...uclar(s), ...(j > i ? uclar(siralar[j]) : [])], s.bosluklar.length ? s.bosluklar : 0]);
      i = j + 1;
    }
    return { ...b, p };
  }) };
}

export function ac(paket: Paket): StadyumVerisi {
  return { ...paket, bloklar: paket.bloklar.map(({ p, ...b }) => ({
    ...b,
    siralar: p.flatMap(([no0, no1, ilkKoltuk, adet, u, bosluk]) => Array.from({ length: no1 - no0 + 1 }, (_, i): Sira => {
      const n = u.slice(0, 6).map((v, k) => (i ? v + ((u[k + 6] - v) * i) / (no1 - no0) : v));
      return { no: no0 + i, bas: n.slice(0, 3) as Nokta, son: n.slice(3) as Nokta, ilkKoltuk, adet, bosluklar: bosluk || [] };
    })),
  })) };
}
