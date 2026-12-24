import type { Nokta } from "./tipler.ts";
import { type Ag, Cizici, onalti, R } from "./yapi.ts";

/**
 * Stadyumun yanındaki simgeler ve çevre düzeni: deniz feneri ve bahçesi, stat önündeki heykeller, duraklar.
 * Fenerin yeri OpenStreetMap'ten (way 236464877), biçimi ve heykellerin duruşu Wikimedia Commons
 * ile haber fotoğraflarından yaklaşık çıkarıldı. Beş kaidenin dizilişi Gazete Kadıköy'ün 24 Nisan 2024
 * tarihli fotoğrafındandır: Eda Erdem en solda, Migros'a doğru dört kaide. Bahçe deseni temsilidir.
 */
export const FENER = { x: 178, z: 25, isikY: 14 };
/** Heykel sırasının ortası, sıranın yönü ve yüzlerin baktığı yön (Migros'un önü, caddeye dönük). `T`: kaide boyu. */
export const HEYKEL = { T: 2.65, orta: [32.56, -132.58], boyunca: [-0.488, 0.871], one: [-0.871, -0.488], aralik: 5 } as const;

type Renk = [number, number, number];
const K = {
  beyaz: onalti(0xeef0ee), golgeli: onalti(0xc9cdcc), cam: onalti(0x9fd0d8), metal: onalti(0x5b636b), kaya: onalti(0x5a5650),
  bronz: onalti(0x65523f), bronzAcik: onalti(0xcf9354), top: onalti(0x54463a), kaide: onalti(0x2c2f34), kaideUst: onalti(0x4b5055), levha: onalti(0x5a4433), yesilGranit: onalti(0x4d5a54),
  cit: onalti(0x3f7a2c), citUst: onalti(0x5a9a3a), servi: onalti(0x24502a), yaprak: onalti(0x3c6b33), govde: onalti(0x5d4a39),
  sari: onalti(0xe6bd2c), turuncu: onalti(0xe07a24), mor: onalti(0x8d7f9c), toprak: onalti(0x6e4a34), cicek: onalti(0xc4586a), tas: onalti(0xaeb0ad),
};
const TAU = Math.PI * 2;

/** Düşey eksen çevresinde dönen gövde; `profil`: [yükseklik, yarıçap] çiftleri. */
function donel(c: Cizici, x: number, z: number, profil: [number, number][], n: number, r: Renk | ((i: number, j: number) => Renk)) {
  const p = (i: number, [y, yc]: [number, number]): Nokta => [x + Math.cos((i * TAU) / n) * yc, y, z + Math.sin((i * TAU) / n) * yc];
  for (let j = 1; j < profil.length; j++) for (let i = 0; i < n; i++) c.dortgen(p(i, profil[j - 1]), p(i + 1, profil[j - 1]), p(i + 1, profil[j]), p(i, profil[j]), typeof r === "function" ? r(i, j) : r);
}
const kure = (c: Cizici, x: number, y: number, z: number, yc: number, r: Renk, n = 8, m = 5, uzama = 1) =>
  donel(c, x, z, Array.from({ length: m + 1 }, (_, j): [number, number] => { const a = -Math.PI / 2 + (j * Math.PI) / m; return [y + Math.sin(a) * yc * uzama, Math.cos(a) * yc]; }), n, r);

function kutu(c: Cizici, [x, z]: readonly number[], [ux, uz]: readonly number[], en: number, boy: number, y0: number, y1: number, r: Renk, ust = r) {
  const p = (u: number, v: number, y: number): Nokta => [x + ux * u * en / 2 - uz * v * boy / 2, y, z + uz * u * en / 2 + ux * v * boy / 2];
  const k = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  k.forEach(([u, v], i) => { const [s, t] = k[(i + 1) % 4]; c.dortgen(p(u, v, y0), p(s, t, y0), p(s, t, y1), p(u, v, y1), r); });
  c.dortgen(p(-1, -1, y1), p(1, -1, y1), p(1, 1, y1), p(-1, 1, y1), ust);
}

function balkon(c: Cizici, x: number, z: number, y: number, yc: number, n: number) {
  const p = (i: number, h: number): Nokta => [x + Math.cos((i * TAU) / n) * yc, y + h, z + Math.sin((i * TAU) / n) * yc];
  for (let i = 0; i < n; i++) {
    c.cubuk(p(i, 0), p(i, 1), i % 4 ? 0.05 : 0.22, i % 4 ? K.metal : K.beyaz);
    for (const h of [0.5, 0.95]) c.cubuk(p(i, h), p(i + 1, h), 0.05, K.metal);
  }
}

function fener(c: Cizici) {
  const { x, z } = FENER;
  donel(c, x, z, [[0, 4.6], [0.35, 4.1], [0.7, 3.5], [0.75, 0]], 11, (i, j) => (j === 3 ? K.tas : i % 2 ? K.kaya : K.metal));
  donel(c, x, z, [[0.7, 1.62], [8.4, 1.45], [8.5, 1.56], [8.7, 1.56], [8.8, 1.47], [9.5, 1.6], [9.9, 2.1], [10.1, 2.15], [10.1, 1.25], [13.1, 1.2], [13.2, 1.45], [13.35, 1.45], [13.35, 0]], 18, K.beyaz);
  balkon(c, x, z, 10.1, 2.05, 16);
  balkon(c, x, z, 13.35, 1.38, 12);
  donel(c, x, z, [[13.35, 0.62], [14.5, 0.62]], 8, (i) => (i % 2 ? K.cam : K.golgeli));
  donel(c, x, z, [[14.5, 0.8], [14.65, 0.78], [14.95, 0.5], [15.1, 0.12], [15.35, 0.1], [15.4, 0]], 10, K.beyaz);
  // Dibindeki alçak oda.
  kutu(c, [x, z - 2.6], [1, 0], 2.6, 2.8, 0.7, 3.3, K.beyaz, K.golgeli);
}

/** Fenerin çevresindeki çiçek tarhları, budanmış serviler ve küçük ağaçlar. */
function bahce(c: Cizici) {
  const { x, z } = FENER;
  let tohum = 19;
  const rast = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;
  const p = (a: number, r: number, y: number): Nokta => [x + Math.cos(a) * r, y, z + Math.sin(a) * r];
  const RENKLER = [K.sari, K.turuncu, K.mor, K.sari, K.toprak, K.turuncu, K.mor];
  RENKLER.forEach((renk, d) => {
    const [a0, a1, B] = [((d + 0.09) * TAU) / 7, ((d + 0.91) * TAU) / 7, 7];
    for (let i = 0; i < B; i++) {
      const t = (k: number) => a0 + ((a1 - a0) * k) / B;
      // Tarhın iç ve dış kenarı dalgalıdır; fotoğraftaki gibi sivrilerek biter.
      const ic = (k: number) => 9 + 2.2 * Math.sin((k / B) * Math.PI);
      const dis = (k: number) => 14 + 9 * Math.sin((k / B) * Math.PI * 0.8 + 0.35 * (d % 3));
      const [orta0, orta1] = [(ic(i) + dis(i)) / 2, (ic(i + 1) + dis(i + 1)) / 2];
      const ton = () => { const g = 0.82 + rast() * 0.36; return [g, g, g, g] as [number, number, number, number]; };
      c.dortgen(p(t(i), ic(i), 0.16), p(t(i + 1), ic(i + 1), 0.16), p(t(i + 1), orta1, 0.24), p(t(i), orta0, 0.24), renk, ton());
      c.dortgen(p(t(i), orta0, 0.24), p(t(i + 1), orta1, 0.24), p(t(i + 1), dis(i + 1), 0.16), p(t(i), dis(i), 0.16), RENKLER[(d + 2) % 7], ton());
      for (const [f, w] of [[ic, -0.55], [dis, 0.55]] as const) {
        c.dortgen(p(t(i), f(i) + w, 0), p(t(i + 1), f(i + 1) + w, 0), p(t(i + 1), f(i + 1) + w, 0.5), p(t(i), f(i) + w, 0.5), K.cit);
        c.dortgen(p(t(i), f(i) + w, 0.5), p(t(i + 1), f(i + 1) + w, 0.5), p(t(i + 1), f(i + 1), 0.5), p(t(i), f(i), 0.5), K.citUst);
      }
    }
  });
  for (let i = 0; i < 12; i++) {
    // "Fener" bakış noktasının önü açık kalır (lib/noktalar.ts).
    if (i < 3) continue;
    const [sx, , sz] = p((i * TAU) / 12 + 0.2, 26.5 + (i % 3), 0);
    const h = 3.8 + rast() * 1.4;
    donel(c, sx, sz, [[0, 0.7], [h * 0.35, 1.15], [h * 0.75, 0.75], [h, 0]], 7, K.servi);
  }
  for (let i = 0; i < 11; i++) {
    const [sx, , sz] = p((i * TAU) / 11 + 0.45, 31, 0);
    c.cubuk([sx, 0, sz], [sx, 2, sz], 0.16, K.govde);
    kure(c, sx, 3.2, sz, 1.35 + rast() * 0.35, i % 3 ? K.yaprak : K.cicek, 7, 4, 1.05);
  }
}

type UV = [u: number, y: number, v: number];
type Poz = {
  kalca: UV[][]; kol: UV[][]; bas: UV; egim: number; toplar: UV[];
  /** Voleybolcu: çubuksuz üst, dar tayt ve savrulan örgülü saç. */
  sac?: UV[];
  /** Takım elbise ve göğüste tutulan kitap. */
  ceket?: boolean;
};
/** Yere ve boya göre eklem yerleri: u izleyenin sağı, v izleyene doğru. Boy 1,8 birimdir. */
const POZLAR: Record<"eda" | "alex" | "lefter" | "can" | "ataturk", Poz> = {
  eda: { // Bir kolu havada, ileriyi gösteriyor.
    kalca: [[[-0.09, 0.95, 0], [-0.15, 0.52, 0.03], [-0.22, 0.08, 0]], [[0.09, 0.95, 0], [0.15, 0.52, 0.04], [0.23, 0.08, 0.02]]],
    kol: [[[-0.2, 1.46, 0], [-0.31, 1.71, 0.05], [-0.35, 1.98, 0.12]], [[0.2, 1.46, 0], [0.31, 1.2, 0.02], [0.38, 0.96, 0.06]]],
    bas: [0, 1.71, 0.02], egim: 0, toplar: [], sac: [[0.02, 1.79, -0.08], [0.06, 1.9, -0.12], [0.13, 1.96, -0.12], [0.22, 2.06, -0.1]],
  },
  ataturk: { // Ayakta, göğsünde kitap tutuyor.
    kalca: [[[-0.09, 0.95, 0], [-0.1, 0.52, 0.01], [-0.11, 0.07, 0]], [[0.09, 0.95, 0], [0.11, 0.52, 0.03], [0.14, 0.07, 0.05]]],
    kol: [[[-0.24, 1.45, 0], [-0.33, 1.18, 0.02], [0.02, 1.27, 0.2]], [[0.24, 1.45, 0], [0.31, 1.17, -0.03], [0.32, 0.9, 0.04]]],
    bas: [0, 1.7, 0.02], egim: 0, toplar: [], ceket: true,
  },
  alex: { // Gol sevinciyle koşarken bir eli ağzında.
    kalca: [[[0.09, 0.95, 0], [0.07, 0.54, 0.2], [0.11, 0.08, 0.06]], [[-0.1, 0.95, 0], [-0.06, 0.56, 0.06], [-0.1, 0.52, -0.4]]],
    kol: [[[-0.24, 1.46, 0], [-0.36, 1.18, -0.08], [-0.34, 0.98, 0.14]], [[0.24, 1.46, 0], [0.42, 1.28, 0.1], [0.15, 1.62, 0.17]]], bas: [0, 1.7, 0.05], egim: 0.05, toplar: [],
  },
  lefter: { // Topa vururken.
    kalca: [[[-0.1, 0.93, 0], [-0.22, 0.56, 0.1], [-0.38, 0.14, -0.14]], [[0.1, 0.93, 0], [0.3, 0.54, 0.16], [0.42, 0.08, 0.06]]],
    kol: [[[-0.24, 1.43, 0], [-0.42, 1.16, 0.02], [-0.52, 0.9, 0.06]], [[0.24, 1.44, 0], [0.55, 1.42, 0.05], [0.84, 1.36, 0.12]]], bas: [-0.02, 1.68, 0.08], egim: 0.03, toplar: [[-0.12, 0.13, 0.32]],
  },
  can: { // Bir ayağı topun üstünde, bir top kolunun altında.
    kalca: [[[-0.1, 0.95, 0], [-0.1, 0.52, 0.03], [-0.11, 0.08, 0]], [[0.1, 0.95, 0], [0.17, 0.62, 0.24], [0.17, 0.32, 0.24]]],
    kol: [[[-0.24, 1.46, 0], [-0.38, 1.2, 0], [-0.4, 0.98, 0.12]], [[0.24, 1.46, 0], [0.47, 1.2, -0.06], [0.2, 1.02, 0.1]]], bas: [0, 1.71, 0.02], egim: 0, toplar: [[0.17, 0.13, 0.26], [-0.46, 0.93, 0.14]],
  },
};

/** Basamaklı siyah granit kaide ve ön yüzündeki bronz levha. */
function kaide(c: Cizici, [x, z]: readonly number[], [fx, fz]: readonly number[], bos: boolean) {
  const u = [fz, -fx], one = (m: number) => [x + fx * m, z + fz * m];
  kutu(c, one(0), u, 3.6, 2.7, 0, 0.42, K.kaide, K.kaideUst);
  kutu(c, one(-0.05), u, 2.8, 1.7, 0.42, 1.15, K.kaide, K.kaideUst);
  kutu(c, one(0.05), u, 1.7, 1.7, 0.42, 2.35, K.kaide, K.kaideUst);
  kutu(c, one(0), u, 1.15, 1.15, 2.35, HEYKEL.T, K.kaide, K.kaideUst);
  if (!bos) kutu(c, one(0.91), u, 1.2, 0.04, 0.8, 2.1, K.levha);
}

function heykel(c: Cizici, [ox, oz]: readonly number[], [fx, fz]: readonly number[], poz: Poz, T: number, O: number) {
  // Heykele bakanın sağı, yüz yönünün soluna düşer.
  const [sx, sz] = [fz, -fx];
  const n = ([u, y, v]: UV): Nokta => [ox + (sx * u + fx * v) * O, T + y * O, oz + (sz * u + fz * v) * O];

  /** İki nokta arasında incelen, yuvarlak kesitli parça. */
  const boru = (a: UV, b: UV, ra: number, rb: number, r: Renk, N = 7) => {
    const y = b.map((q, i) => q - a[i]);
    const l = Math.hypot(...y) || 1;
    const [dx, dy, dz] = y.map((q) => q / l);
    const m = Math.hypot(dx, dy) || 1;
    const [e, g]: [UV, UV] = Math.abs(dz) > 0.95 ? [[1, 0, 0], [0, 1, 0]] : [[-dy / m, dx / m, 0], [(-dx * dz) / m, (-dy * dz) / m, m]];
    const k = (q: UV, yc: number, i: number) => { const [s, t] = [Math.cos((i * TAU) / N) * yc, Math.sin((i * TAU) / N) * yc]; return n([0, 1, 2].map((j) => q[j] + e[j] * s + g[j] * t) as UV); };
    for (let i = 0; i < N; i++) c.dortgen(k(a, ra, i), k(a, ra, i + 1), k(b, rb, i + 1), k(b, rb, i), r);
  };
  const top = ([u, y, v]: UV, yc: number, r: Renk, uz = 1, N = 9) => { const q = n([u, y, v]); kure(c, q[0], q[1], q[2], yc * O, r, N, 6, uz); };

  for (const [kalca, diz, ayak] of poz.kalca) {
    const sort: UV = [0, 1, 2].map((i) => kalca[i] + (diz[i] - kalca[i]) * 0.62) as UV;
    if (poz.ceket) { // Düz inen pantolon paçası.
      boru([kalca[0], kalca[1] + 0.04, kalca[2]], ayak, 0.115, 0.082, K.bronz, 8);
      boru([ayak[0], 0.03, ayak[2] - 0.06], [ayak[0], 0.03, ayak[2] + 0.2], 0.055, 0.045, K.bronz, 6);
      continue;
    }
    const tayt = poz.sac !== undefined;
    boru([kalca[0], kalca[1] + 0.04, kalca[2]], sort, tayt ? 0.115 : 0.13, tayt ? 0.085 : 0.145, K.bronz, 8);
    boru(sort, diz, 0.088, 0.068, K.bronz);
    top(diz, 0.072, K.bronz, 1, 7);
    boru(diz, [0, 1, 2].map((i) => diz[i] + (ayak[i] - diz[i]) * 0.35) as UV, 0.066, 0.078, K.bronz);
    boru([0, 1, 2].map((i) => diz[i] + (ayak[i] - diz[i]) * 0.35) as UV, ayak, 0.078, 0.045, K.bronz);
    // Ayak öne uzanır; geriye bükülen bacakta aşağı sarkar.
    const havada = ayak[2] < -0.3;
    boru([ayak[0], ayak[1] - 0.02, ayak[2] - 0.05], havada ? [ayak[0], ayak[1] - 0.2, ayak[2] - 0.05] : [ayak[0], ayak[1] - 0.04, ayak[2] + 0.2], 0.055, 0.04, K.bronz, 6);
  }
  // Çubuklu forma: çevredeki dilimler sırayla koyu ve parlak bronzdur.
  const halka: [number, number, number][] = poz.ceket
    ? [[0.72, 0.215, 0.15], [0.95, 0.195, 0.14], [1.12, 0.185, 0.135], [1.3, 0.215, 0.145], [1.45, 0.235, 0.13], [1.53, 0.09, 0.08]]
    : poz.sac ? [[0.92, 0.15, 0.11], [1.06, 0.135, 0.1], [1.28, 0.17, 0.12], [1.44, 0.19, 0.11], [1.52, 0.09, 0.075]] : [[0.92, 0.165, 0.12], [1.08, 0.16, 0.115], [1.28, 0.2, 0.135], [1.44, 0.225, 0.125], [1.52, 0.1, 0.08]];
  const N = 16;
  const g = ([y, a, b]: [number, number, number], i: number) => n([Math.cos((i * TAU) / N) * a, y, Math.sin((i * TAU) / N) * b + (y - 0.92) * poz.egim * 2]);
  for (let j = 1; j < halka.length; j++) for (let i = 0; i < N; i++) c.dortgen(g(halka[j - 1], i), g(halka[j - 1], i + 1), g(halka[j], i + 1), g(halka[j], i), j < 4 && !poz.sac && !poz.ceket && Math.floor(i / 2) % 2 ? K.bronzAcik : K.bronz);
  for (const [omuz, dirsek, el] of poz.kol) {
    boru(omuz, [0, 1, 2].map((i) => omuz[i] + (dirsek[i] - omuz[i]) * 0.65) as UV, 0.082, 0.078, K.bronz);
    boru(omuz, dirsek, 0.055, 0.05, K.bronz);
    boru(dirsek, el, 0.05, 0.034, K.bronz);
    top(dirsek, 0.051, K.bronz, 1, 6);
    top(el, 0.055, K.bronz, 1, 6);
    top(omuz, 0.085, K.bronz, 1, 7);
  }
  boru([poz.bas[0] * 0.5, 1.48, poz.bas[2] * 0.6], poz.bas, 0.062, 0.058, K.bronz);
  top(poz.bas, 0.108, K.bronz, 1.25, 10);
  for (const t of poz.toplar) top(t, 0.125, K.top);
  poz.sac?.forEach((a, i, l) => { if (i) boru(l[i - 1], a, 0.045 - i * 0.004, 0.041 - i * 0.004, K.bronz, 6); });
  if (poz.ceket) {
    const k = (u: number, y: number, v: number) => n([u, y, v]);
    c.dortgen(k(-0.13, 1.22, 0.2), k(0.12, 1.26, 0.2), k(0.09, 1.48, 0.17), k(-0.16, 1.44, 0.17), K.bronzAcik);
  }
}

/** Beş kaidenin yeri, caddeden bakınca soldan sağa; sonuncusu boştur. */
export const heykelYerleri = () => [-2, -1, 0, 1, 2].map((i) => [0, 1].map((e) => HEYKEL.orta[e] + HEYKEL.boyunca[e] * i * HEYKEL.aralik));
/** Kulüp girişinin yanında, otopark kapısının önündeki Atatürk heykeli. */
export const ATATURK = { yer: [5.2, -112.4], one: [-0.448, -0.894], T: 2.3 } as const;

function durak(c: Cizici, x: number, z: number, u: [number, number]) {
  const p = (a: number, y: number, b: number): Nokta => [x + u[0] * a - u[1] * b, y, z + u[1] * a + u[0] * b];
  for (const a of [-2, 0, 2]) c.cubuk(p(a, 0, 0), p(a, 2.5, 0), 0.1, K.metal);
  c.dortgen(p(-2, 0.4, 0), p(2, 0.4, 0), p(2, 2.2, 0), p(-2, 2.2, 0), K.cam);
  kutu(c, [x - u[1] * 0.6, z + u[0] * 0.6], u, 4.4, 1.7, 2.5, 2.65, K.metal);
  kutu(c, [x - u[1] * 0.35, z + u[0] * 0.35], u, 3.2, 0.4, 0.42, 0.5, K.govde);
}

function lamba(c: Cizici, x: number, z: number, dx: number, dz: number) {
  c.cubuk([x, 0, z], [x, 9, z], 0.17, K.metal);
  c.cubuk([x, 9, z], [x + dx * 2.2, 9.5, z + dz * 2.2], 0.1, K.metal);
  c.cubuk([x + dx * 2, 9.45, z + dz * 2], [x + dx * 2.9, 9.6, z + dz * 2.9], 0.26, K.beyaz);
}

export function peyzajAgi(): Ag {
  const c = new Cizici();
  fener(c);
  bahce(c);
  // Kavşak yolunun iç kenarındaki korkuluk ve lambalar.
  const yol: [number, number][] = [[139, 64], [138, 47], [138.5, 31], [142.5, 17], [150, 6.5], [158, -0.5], [169, -5.5], [182, -7.6], [193, -6.4], [204, -2.4], [214, 5.6], [221, 18.5], [224, 32], [222.6, 48], [216, 61], [206, 69]];
  yol.forEach((b, i) => {
    if (i) for (const y of [0.45, 0.75]) c.cubuk([yol[i - 1][0], y, yol[i - 1][1]], [b[0], y, b[1]], 0.09, K.golgeli);
    c.cubuk([b[0], 0, b[1]], [b[0], 0.8, b[1]], 0.12, K.metal);
    const [dx, dz] = [b[0] - FENER.x, b[1] - FENER.z];
    if (i % 3 === 1) lamba(c, b[0], b[1], dx / Math.hypot(dx, dz), dz / Math.hypot(dx, dz));
  });

  // Migros'un önündeki meydan ve heykeller. `m`: sıra boyunca ve caddeye doğru metre.
  const m = (a: number, o: number, y = 0.03): Nokta => [0, 1].map((e) => HEYKEL.orta[e] + HEYKEL.boyunca[e] * a + HEYKEL.one[e] * o).flatMap((q, e) => (e ? [y, q] : [q])) as Nokta;
  c.dortgen(m(-16, 3.6), m(13, 3.6), m(13, -7), m(-16, -7), R.pist);
  for (let a = -15; a < 13; a += 2) c.dortgen(m(a, -2.6, 0.05), m(Math.min(13, a + 2), -2.6, 0.05), m(Math.min(13, a + 2), -2.3, 0.05), m(a, -2.3, 0.05), (a + 15) % 4 ? K.beyaz : R.sari);
  for (const a of [-4, 7.5]) {
    const [x, , z] = m(a, -3.4);
    c.cubuk([x, 0, z], [x, 5.2, z], 0.12, K.metal);
    donel(c, x, z, [[5.2, 0.05], [5.6, 0.3], [5.75, 0.55], [5.85, 0]], 8, K.golgeli);
  }
  heykelYerleri().forEach((yer, i) => {
    const poz = [POZLAR.eda, POZLAR.alex, POZLAR.lefter, POZLAR.can][i];
    kaide(c, yer, HEYKEL.one, !poz);
    if (poz) heykel(c, yer, HEYKEL.one, poz, HEYKEL.T, 1.3);
  });
  const { yer, one, T } = ATATURK;
  kutu(c, yer, [one[1], -one[0]], 3.4, 3.4, 0, 0.2, K.kaide, K.kaideUst);
  kutu(c, yer, [one[1], -one[0]], 2.5, 1, 0.2, 1.85, K.yesilGranit);
  kutu(c, yer, [one[1], -one[0]], 1.5, 1.7, 0.2, 1.95, K.yesilGranit);
  kutu(c, yer, [one[1], -one[0]], 1.15, 1.15, 1.95, T, K.kaide, K.kaideUst);
  heykel(c, yer, one, POZLAR.ataturk, T, 1.75);

  for (const [x, z, u] of [[-128, 71, [0.98, 0.2]], [-165, -89, [-0.97, 0.24]], [-175, 89, [-0.98, -0.2]]] as [number, number, [number, number]][]) durak(c, x, z, u);
  return c.bitir();
}
