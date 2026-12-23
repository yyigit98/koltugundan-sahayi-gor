import { C, CADDE, EK, kenarYuzu, nk, type P2, Yuz } from "./cephe.ts";
import { ara, halka, KESIT, uzaklik } from "./halka.ts";
import type { Nokta } from "./tipler.ts";
import { type Ag, Cizici, onalti, R } from "./yapi.ts";

/**
 * Yalnızca sokaktan bakarken görülen ayrıntılar; Dış cephe açılınca indirilir.
 * Gerçek zemindeki eğim yoktur: Bağdat Caddesi'nin güneye inişi düz çizilir.
 */

type Renk = [number, number, number];

/** Yüze dik parmaklık. */
function kenarParmaklik(f: Yuz, x: number, o0: number, o1: number, r: Renk) {
  for (const h of [0.26, 1.49]) f.cubuk(x, h, o0, x, h, o1, 0.06, r);
  for (let o = o0; o <= o1; o += 0.24) f.cubuk(x, 0.14, o, x, 1.49, o, 0.04, r);
}

/** Kulüp girişinin önündeki mavi korkuluk ve çatılı üç geçiş kapısı. */
function kulupKorkulugu(f: Yuz) {
  const { kulup, fenerium } = CADDE;
  const [k0, k1, o] = [kulup[0] - 1, fenerium[0] + 5, 4.1];
  const gecis = [kulup[0] + 5.4, kulup[0] + 11.2, kulup[0] + 14.6];
  let son = k0;
  for (const x of gecis) {
    f.parmaklik(son, x, 0.14, o, C.mavi, 1.35, 0.24);
    for (const u of [0, 1.3]) {
      f.kutu(x + u, x + u + 0.35, 0.14, 1.25, o - 0.5, o + 0.5, C.mavi);
      for (const oo of [o - 0.45, o + 0.45]) f.cubuk(x + u + 0.17, 1.2, oo, x + u + 0.17, 2.4, oo, 0.07, C.mavi);
    }
    f.kutu(x - 0.15, x + 1.8, 2.4, 2.58, o - 0.75, o + 0.75, C.mavi);
    son = x + 1.65;
  }
  f.parmaklik(son, k1, 0.14, o, C.mavi, 1.35, 0.24);
  kenarParmaklik(f, k0, 0.3, o, C.mavi);
}

/** Maraton girişinin bilet kontrolü: sarı kapı çerçeveleri ve aralarındaki korkuluk. */
function maratonKorkulugu(f: Yuz) {
  const X = (x: number) => x + f.boy / 2;
  for (const [a, b] of [[-9, -3.6], [-2.4, 3.6], [4.8, 7.4], [12.2, 15], [16.2, 22], [23.2, 28]]) f.parmaklik(X(a), X(b), 0.14, 6.6, C.lamelUc);
  for (const x of [-3.6, 3.6, 15, 22]) {
    for (const u of [0, 1.2]) f.kutu(X(x) + u - 0.08, X(x) + u + 0.08, 0.14, 2.5, 6.1, 7.1, R.sari);
    f.kutu(X(x) - 0.08, X(x) + 1.28, 2.3, 2.5, 6.1, 7.1, R.sari);
  }
}

/** Yol: orta çizgiyi izleyen asfalt şerit ve kesik çizgiler. */
function yol(c: Cizici, hat: P2[], en: number, y: number, cizgi = true) {
  const yan = hat.map((p, i): P2 => {
    const [a, b] = [hat[Math.max(0, i - 1)], hat[Math.min(hat.length - 1, i + 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  });
  const q = (i: number, o: number, yy = y): Nokta => [hat[i][0] + yan[i][0] * o, yy, hat[i][1] + yan[i][1] * o];
  for (let i = 1; i < hat.length; i++) {
    c.dortgen(q(i - 1, -en / 2), q(i, -en / 2), q(i, en / 2), q(i - 1, en / 2), R.betonUst);
    for (const o of [-en / 2 + 0.25, en / 2 - 0.35]) c.dortgen(q(i - 1, o, y + 0.01), q(i, o, y + 0.01), q(i, o + 0.1, y + 0.01), q(i - 1, o + 0.1, y + 0.01), C.serit);
    if (!cizgi) continue;
    const l = uzaklik(q(i - 1, 0), q(i, 0));
    for (let s = 1; s + 2.5 < l; s += 6) {
      const n = (o: number, m: number) => ara(q(i - 1, o, y + 0.01), q(i, o, y + 0.01), m / l);
      c.dortgen(n(-0.07, s), n(-0.07, s + 2.5), n(0.07, s + 2.5), n(0.07, s), C.serit);
    }
  }
}

/** Kaldırım: iki hat arasında yükseltilmiş taş, dış kenarında bordür. */
function kaldirim(c: Cizici, ic: P2[], dis: P2[]) {
  const y = 0.14;
  for (let i = 1; i < ic.length; i++) {
    c.dortgen(nk(ic[i - 1], y), nk(ic[i], y), nk(dis[i], y), nk(dis[i - 1], y), R.pist);
    c.dortgen(nk(dis[i - 1], 0), nk(dis[i], 0), nk(dis[i], y), nk(dis[i - 1], y), R.duvar);
    const [a, b] = [nk(dis[i - 1], y + 0.01), nk(dis[i], y + 0.01)];
    const [g, h] = [nk(ic[i - 1], y + 0.01), nk(ic[i], y + 0.01)];
    const [t, l] = [0.3 / uzaklik(a, g), uzaklik(a, b)];
    const [a2, b2] = [ara(a, g, t), ara(b, h, 0.3 / uzaklik(b, h))];
    const n = Math.max(1, Math.round(l / 1.5));
    for (let k = 0; k < n; k++) c.dortgen(ara(a, b, k / n), ara(a, b, (k + 1) / n), ara(a2, b2, (k + 1) / n), ara(a2, b2, k / n), k % 2 ? C.bordur : R.duvar);
  }
}

function arac(c: Cizici, x: number, z: number, aci: number, r: Renk) {
  const [cs, sn] = [Math.cos(aci), Math.sin(aci)];
  const n = (u: number, y: number, v: number): Nokta => [x + u * cs - v * sn, y, z + u * sn + v * cs];
  const govde = (alt: number[], ust: number[], y0: number, y1: number, yan: Renk, tepe: Renk) => {
    const k = ([a, b, w]: number[], y: number) => [n(a, y, -w), n(b, y, -w), n(b, y, w), n(a, y, w)];
    const [p, q] = [k(alt, y0), k(ust, y1)];
    for (let i = 0; i < 4; i++) c.dortgen(p[i], p[(i + 1) % 4], q[(i + 1) % 4], q[i], yan);
    c.dortgen(q[0], q[1], q[2], q[3], tepe);
  };
  govde([-2.15, 2.15, 0.86], [-2.2, 2.2, 0.9], 0.28, 0.62, r, r);
  govde([-2.2, 2.2, 0.9], [-2.1, 2.05, 0.82], 0.62, 0.92, r, r);
  govde([-1.95, 1.15, 0.8], [-1.35, 0.35, 0.64], 0.92, 1.45, C.camKoyu, r);
  for (const u of [-1.35, 1.35]) for (const v of [-0.86, 0.86]) {
    const D = 8;
    for (let i = 0; i < D; i++) {
      const [a, b] = [(i * 6.2832) / D, ((i + 1) * 6.2832) / D];
      const o = v + Math.sign(v) * 0.06;
      c.dortgen(n(u, 0.33, o), n(u + 0.33 * Math.cos(a), 0.33 + 0.33 * Math.sin(a), o), n(u + 0.33 * Math.cos(b), 0.33 + 0.33 * Math.sin(b), o), n(u, 0.33, o), i % 2 ? C.siyah : R.karanlik);
    }
  }
  for (const v of [-0.62, 0.62]) {
    c.dortgen(n(2.21, 0.62, v - 0.2), n(2.21, 0.62, v + 0.2), n(2.18, 0.78, v + 0.2), n(2.18, 0.78, v - 0.2), C.beyaz);
    c.dortgen(n(-2.21, 0.62, v - 0.2), n(-2.21, 0.62, v + 0.2), n(-2.18, 0.8, v + 0.2), n(-2.18, 0.8, v - 0.2), onalti(0xb02020));
  }
}

/** Kışın yapraksız çınar. */
function cinar(c: Cizici, x: number, z: number, boy: number) {
  let tohum = Math.abs(Math.round(x * 31 + z * 17)) + 7;
  const rast = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;
  const dal = (p: Nokta, yon: Nokta, l: number, k: number, kat: number) => {
    const q: Nokta = [p[0] + yon[0] * l, p[1] + yon[1] * l, p[2] + yon[2] * l];
    c.cubuk(p, q, k, C.govde);
    if (!kat) return;
    for (let i = 0; i < 3; i++) {
      const a = rast() * 6.283;
      const v: Nokta = [yon[0] + Math.cos(a) * 0.62, yon[1] * 0.8 + 0.25, yon[2] + Math.sin(a) * 0.62];
      const m = Math.hypot(...v);
      dal(q, [v[0] / m, v[1] / m, v[2] / m], l * (0.62 + rast() * 0.16), k * 0.58, kat - 1);
    }
  };
  dal([x, 0, z], [0, 1, 0], boy * 0.36, 0.42, 4);
}

function direk(c: Cizici, x: number, z: number, dx: number, dz: number) {
  c.cubuk([x, 0, z], [x, 8.6, z], 0.16, C.koyuPanel);
  c.cubuk([x, 8.6, z], [x + dx * 1.9, 9.3, z + dz * 1.9], 0.1, C.koyuPanel);
  c.cubuk([x + dx * 1.7, 9.24, z + dz * 1.7], [x + dx * 2.6, 9.4, z + dz * 2.6], 0.26, C.lamelUc);
}

/** Yakından bakılan iki caddenin zemini ve eşyası; kalan her yer çevre görselidir. */
export function sokakAgi(): Ag {
  const c = new Cizici();
  c.kusak(halka(KESIT.cephe.d, 0), halka(KESIT.cephe.d + 24, -0.02), R.pist, (k) => k !== 0 && k !== 6);
  // Recep Peker Caddesi: önce mağazaların önündeki park cebi, üstüne yol.
  c.dortgen([16.4, 0.01, -111.1], [-28.5, 0.01, -88.6], [-33.9, 0.01, -99.4], [11, 0.01, -121.9], R.betonUst);
  c.dortgen([-28.5, 0.01, -88.6], [-66, 0.01, -81], [-66, 0.01, -86], [-33.9, 0.01, -99.4], R.betonUst);
  yol(c, [[14.1, -143.3], [6.8, -131.8], [-0.6, -123.2], [-7.7, -116.8], [-17.7, -110.2], [-24.7, -106.1], [-32.2, -101.8], [-40.1, -97.5], [-52.1, -92], [-62.6, -88.1], [-76.3, -85.6], [-115.7, -82.2], [-160.9, -77.9]], 9, 0.03);
  yol(c, [[-4.5, -119.3], [-11.3, -124.2], [-68.3, -163.3]], 6.5, 0.02, false);
  const kay = ([x, z]: P2, n: P2, m: number): P2 => [x + n[0] * m, z + n[1] * m];
  const [n1, n2]: [P2, P2] = [[-0.448, -0.894], [-0.199, -0.98]];
  kaldirim(c, [EK[8], EK[9], EK[10]], [kay(EK[8], n1, 5), kay(EK[9], [-0.33, -0.95], 4.6), kay(EK[10], n2, 2.6)]);
  // Karşı kaldırım.
  kaldirim(c, [[-20, -119.6], [-45, -106.4], [-70, -98]], [[-16.9, -116.4], [-40.8, -102.4], [-66, -92.6]]);

  // Bağdat Caddesi: stadyum önündeki şerit ve orta refüjün ardındaki ana yol.
  yol(c, [[155.9, 86.3], [93.7, 88.1], [77.9, 89.2], [59.9, 90.8 + 1.4], [51.7, 91.6 + 1.6], [20, 95.6], [7.1, 96], [-6.2, 95.8], [-22.4, 94.4], [-36.3, 92.3], [-103.8, 83.6 + 3], [-166.4, 73.3]], 8, 0.02);
  yol(c, [[-168.4, 83.7 + 2], [-134.4, 89.6], [-103.6, 95], [-86.1, 98], [-32.1, 104.6], [-7.9, 106.6], [6.6, 107], [23.1, 106.8], [109.1, 103.5]], 8.4, 0.03);
  kaldirim(c, [[72, 82], [44, 82], [31.5, 82], [-12, 82], [-40, 84.6], [-71.6, 84.6]], [[72, 85.4], [51.7, 88.8], [20, 91.2], [-6.2, 91.4], [-36.3, 88.1], [-72, 86.4]]);
  const refuj: P2[] = [[72, 98.4], [44, 101], [20, 101.4], [-6, 101], [-32, 98.8], [-72, 94]];
  kaldirim(c, refuj.map(([x, z]): P2 => [x, z + 0.9]), refuj);
  refuj.slice(1).forEach((b, i) => {
    const [p, q] = [refuj[i], b];
    const f = new Yuz(c, nk([p[0], p[1] + 0.6]), nk([q[0], q[1] + 0.6]));
    f.parmaklik(0, f.boy, 0.14, 0, onalti(0x4a6c94), 1.05, 0.34);
  });

  for (const [x, z, a, r] of [
    [-33.5, -93.3, 2.76, 0xe6e7e8], [-39.5, -91.3, 2.8, 0x2b2f36], [-46.2, -89.4, 2.86, 0x9aa1a8], [13.4, -118, 2.68, 0xdfe1e3], [7.6, -114.4 - 0.7, 2.68, 0x3d5a80],
    [-35, -112.5 + 2.2, -0.42, 0xb3272d], [-43, -107 + 0.6, -0.42, 0xf0f0ee], [-52, -101.6, -0.35, 0x54606c],
    [-34, 94.6, 0.17, 0xf0c419], [-58, 91, 0.13, 0xe6e7e8], [30, 104.6, -0.02, 0x2b2f36], [-20, 107.8, 3.2, 0xc9cdd1],
  ]) arac(c, x, z, a, onalti(r));
  cinar(c, 7.4, -110.6, 10.5);
  cinar(c, -47, -109.6, 9);
  cinar(c, -29, -117, 10);
  for (const [x, z, dx, dz] of [[-26, -94.6, -0.45, -0.89], [14, -117.2, -0.45, -0.89], [-58, -86.6, -0.2, -0.98], [36, 102, 0, -1], [-2, 101.9, 0, -1], [-44, 98, 0, -1]]) direk(c, x, z, dx, dz);
  for (const [x, z] of [[2.6, -113], [0.2, -114.2], [-25.6, -99.4], [24, 90.4], [-10, 90.6]]) {
    const D = 8;
    for (let i = 0; i < D; i++) {
      const k = (j: number, r: number, y: number): Nokta => [x + r * Math.cos((j * 6.2832) / D), y, z + r * Math.sin((j * 6.2832) / D)];
      for (const [r0, r1, y0, y1, renk] of [[0.19, 0.13, 0.05, 0.3, C.koni], [0.13, 0.09, 0.3, 0.46, C.beyaz], [0.09, 0.03, 0.46, 0.72, C.koni]] as const) c.dortgen(k(i, r0, y0), k(i + 1, r0, y0), k(i + 1, r1, y1), k(i, r1, y1), renk);
    }
  }
  kulupKorkulugu(new Yuz(c, nk(EK[8]), nk(EK[9])));
  maratonKorkulugu(kenarYuzu(c, 0));
  return c.bitir();
}
