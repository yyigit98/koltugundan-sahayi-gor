import { ara, catiHalka, KESIT, TRIBUN, tribunHatti, uzaklik } from "./halka.ts";
import { siraBul } from "./koltuk.ts";
import type { Blok, Nokta, Sira } from "./tipler.ts";
import { type Ag, bitisikSiralar, catiDilimleri, catiKotu, Cizici, halkada, onKenar, R, yukselt } from "./yapi.ts";

/** Referansla karşılaştırınca eklenen donanım: orta giriş, yayın kabini, deplasman, örtüler, çatı altı. */

/** Fenerium Alt E'nin ortasındaki merdiven, üst köşelerindeki kapılar ve basın tribünü. */
export function feneriumAgi(bloklar: Blok[]): Ag {
  const c = new Cizici();
  const orta = bloklar.find((b) => b.id === "fenerium-alt-e")!;
  orta.siralar.forEach((s, i) => {
    const b = s.bosluklar[0];
    if (!b) return;
    // Koltuklu iki yarının arasındaki krem basamaklar; beton zeminin 1 cm üstünde.
    const y = s.bas[1] + 0.01;
    const ust = (orta.siralar[i + 1]?.bas[1] ?? y + 0.4) + 0.01;
    const boy = uzaklik(s.bas, s.son);
    const n = (x: number, ileri: number, h: number) => { const [p, q] = onKenar(s, ileri); return yukselt(ara(p, q, 0.5 + x / boy), h); };
    const [g, m] = [b.genislik / 2, (y + ust) / 2];
    c.dortgen(n(-g, 0.41, y), n(g, 0.41, y), n(g, 0.03, y), n(-g, 0.03, y), R.basamak, [1.05, 1.05, 0.72, 0.72]);
    c.dortgen(n(-g, 0.03, y), n(g, 0.03, y), n(g, 0.03, m), n(-g, 0.03, m), R.basamakRiht);
    c.dortgen(n(-g, 0.03, m), n(g, 0.03, m), n(g, -0.34, m), n(-g, -0.34, m), R.basamak, [1.05, 1.05, 0.72, 0.72]);
    c.dortgen(n(-g, -0.34, m), n(g, -0.34, m), n(g, -0.34, ust), n(-g, -0.34, ust), R.basamakRiht);
  });
  // Bloğun iki yanındaki merdivenlerin başında krem çerçeveli kapılar.
  const [p, q] = tribunHatti(6, 16.3, KESIT.loca2.y);
  const boy = uzaklik(p, q);
  const yuz = (x: number, w: number, y0: number, y1: number, ileri: number, r: typeof R.krem) => {
    const n = (u: number, y: number): Nokta => { const k = ara(p, q, 0.5 + u / boy); return [k[0], y, k[2] + ileri]; };
    c.dortgen(n(x - w / 2, y0), n(x + w / 2, y0), n(x + w / 2, y1), n(x - w / 2, y1), r);
  };
  for (const x of [-7.95, 7.95]) {
    yuz(x, 2, 10.3, 12.75, 0, R.kremAcik);
    yuz(x, 1.15, 10.3, 12.3, 0.03, R.karanlik);
  }

  // Basın: iki sırada bir masa, üstünde ekranlar. Arkada, çatının altında camlı yayın kabini.
  const basin = bloklar.find((b) => b.tip === "basin")!;
  for (const s of basin.siralar.filter((x) => x.no % 2 === 0 && x.no > 8)) {
    const n = (t: number, ileri: number, h: number) => { const [a, b] = onKenar(s, ileri); return yukselt(ara(a, b, t), s.bas[1] + h); };
    c.dortgen(n(0, 0.42, 0.7), n(1, 0.42, 0.7), n(1, 0.16, 0.7), n(0, 0.16, 0.7), R.masa);
    c.dortgen(n(0, 0.42, 0.42), n(1, 0.42, 0.42), n(1, 0.42, 0.7), n(0, 0.42, 0.7), R.celikKoyu);
    for (let i = 0; i < 7; i++) {
      const [t0, t1] = [(i + 0.38) / 7, (i + 0.55) / 7];
      // Ekranın sahaya bakan arkası koyu, yazara bakan yüzü camdır.
      c.dortgen(n(t0, 0.36, 0.72), n(t1, 0.36, 0.72), n(t1, 0.38, 0.88), n(t0, 0.38, 0.88), R.karanlik);
      c.dortgen(n(t0, 0.35, 0.73), n(t1, 0.35, 0.73), n(t1, 0.37, 0.87), n(t0, 0.37, 0.87), R.cam);
    }
  }
  const { onZ } = TRIBUN;
  const [z0, z1, y0, y1] = [-onZ - 29.6, -onZ - 32, 33.4, 36];
  const kutu = (x0: number, x1: number, a: number, b: number, za: number, zb: number, r: typeof R.krem) => {
    c.dortgen([x0, a, za], [x1, a, za], [x1, b, za], [x0, b, za], r);
    for (const y of [a, b]) c.dortgen([x0, y, za], [x1, y, za], [x1, y, zb], [x0, y, zb], r);
    for (const x of [x0, x1]) c.dortgen([x, a, za], [x, b, za], [x, b, zb], [x, a, zb], r);
  };
  kutu(-7.6, 7.6, y0, y1, z0, z1, R.celikKoyu);
  for (let i = 0; i < 6; i++) kutu(-7.3 + i * 2.45, -5 + i * 2.45, y0 + 0.45, y1 - 0.35, z0 + 0.04, z0, R.camKoyu);
  return c.bitir();
}

/** Deplasman bölümü: Kuzey'in Maraton ucu (alt N-P, üst F-H). Yeri bilet planına göredir. */
const DEPLASMAN = [["kuzey-alt-m", "kuzey-alt-n"], ["kuzey-ust-e", "kuzey-ust-f"]] as const;

function ayirici(bloklar: Blok[], f: (alt0: Nokta, alt1: Nokta, i: number) => void) {
  for (const [a, b] of DEPLASMAN) {
    const [sol, sag] = [a, b].map((id) => bloklar.find((x) => x.id === id)!);
    const nokta = (s: Sira) => { const k = siraBul(sag, s.no)!; return ara(onKenar(s)[1], onKenar(k)[0], 0.5); };
    const l = sol.siralar.filter((s) => bitisikSiralar(sol, sag, s.no)).map(nokta);
    l.slice(1).forEach((p, i) => f(l[i], p, i));
  }
}

/** Deplasman ayırıcısının dikmeleri, üst alındaki örtüler ve çatı altındaki taşıyıcılar. */
export function donanimAgi(bloklar: Blok[]): Ag {
  const c = new Cizici();
  ayirici(bloklar, (p, q, i) => {
    c.cubuk(yukselt(p, p[1] + 2), yukselt(q, q[1] + 2), 0.05, R.sari);
    // Dikme yalnızca başta: araya konan dikme komşu koltuktan sahanın bir noktasını kapatıyor.
    if (i === 0) c.cubuk(p, yukselt(p, p[1] + 2), 0.06, R.sari);
  });

  // Maraton ve Fenerium üst katının alnına asılı lacivert örtüler.
  const { ust, loca, cati } = KESIT;
  for (const kenar of [0, 6]) {
    const [p, q] = tribunHatti(kenar, ust.d - 0.56);
    [0.06, 0.17, 0.3, 0.42, 0.6, 0.71, 0.85].forEach((t, i) => {
      const w = 0.018 + ((i * 7) % 5) * 0.007;
      const [a, b] = [ara(p, q, t - w), ara(p, q, t + w)];
      c.dortgen(yukselt(a, loca.tavan + 0.12), yukselt(b, loca.tavan + 0.12), yukselt(b, ust.y + 0.62), yukselt(a, ust.y + 0.62), R.ortu, [0.7, 0.7, 1.1, 1.1]);
    });
  }

  // Çatının iç ağzını dolaşan üçgen kesitli büyük kiriş.
  const [dIc, dDis] = [cati.onD + 0.9, cati.onD + 3.6];
  const hat = [[dIc, catiKotu(dIc) - 1.1], [dDis, catiKotu(dDis) - 1.1], [(dIc + dDis) / 2, catiKotu(dIc) - 3.5]] as const;
  for (const [d, y] of hat) { const h = catiHalka(d, y); h.forEach((p, i) => c.cubuk(p, h[(i + 1) % 12], 0.3, R.anaKiris)); }
  for (const { kenar, t0, t1 } of catiDilimleri()) for (const [a, b] of [[t0, (t0 + t1) / 2], [(t0 + t1) / 2, t1]]) {
    const n = (k: 0 | 1 | 2, t: number) => halkada(hat[k][0], hat[k][1], kenar, t);
    const m = (a + b) / 2;
    c.cubuk(n(0, a), n(2, m), 0.16, R.anaKiris);
    c.cubuk(n(2, m), n(0, b), 0.16, R.anaKiris);
    c.cubuk(n(1, a), n(2, m), 0.16, R.anaKiris);
  }
  // Membranı geren kemerler: dilim başına iki ince yay.
  for (const { kenar, t0, t1 } of catiDilimleri()) for (const d of [6, 24]) {
    const n = (s: number, dd: number) => { const p = halkada(d + dd, catiKotu(d) - 0.25 + 2 * (4 * s * (1 - s)) ** 0.75, kenar, t0 + (t1 - t0) * s); return p; };
    for (let i = 0; i < 6; i++) c.dortgen(n(i / 6, 0), n((i + 1) / 6, 0), n((i + 1) / 6, 0.22), n(i / 6, 0.22), R.celikKoyu);
  }
  // Kedi yolu ve altına asılı hoparlör kümeleri.
  const yol = [cati.onD + 9, cati.onD + 9.9].map((d) => catiHalka(d, catiKotu(d) - 3));
  c.kusak(yol[0], yol[1], R.celikKoyu);
  yol[0].forEach((p, i) => c.cubuk(yukselt(p, p[1] + 1), yukselt(yol[0][(i + 1) % 12], p[1] + 1), 0.06, R.sari));
  catiDilimleri().forEach(({ kenar, t0, t1 }, i) => {
    const d = cati.onD + 9.4;
    const y = catiKotu(d) - 3;
    const k = halkada(d, y, kenar, t0);
    c.cubuk(k, yukselt(k, y + 2.6), 0.08, R.celik);
    if (i % 4 !== 1) return;
    const o = halkada(d, y - 0.75, kenar, (t0 + t1) / 2);
    c.cubuk(yukselt(o, y - 1.4), yukselt(o, y - 0.1), 0.8, R.karanlik);
  });
  return c.bitir();
}

/** Deplasman ayırıcısının camı; loca korkuluğunun camıyla birlikte saydam çizilir. */
export function ayiriciCamAgi(bloklar: Blok[]): Ag {
  const c = new Cizici();
  ayirici(bloklar, (p, q) => c.dortgen(p, q, yukselt(q, q[1] + 1.95), yukselt(p, p[1] + 1.95), R.beyaz));
  return c.bitir();
}
