/** Dikişsiz beton ve çim dokularını üretir: npm run doku. Sabit tohumludur, çıktı hep aynıdır. */
import { mkdirSync, statSync } from "node:fs";
import sharp from "sharp";

const N = 512;
let tohum = 11;
const rast = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;
const sar = (v) => ((v % N) + N) % N;

/** Kenarları birleşen değer gürültüsü; `hucre` karo başına göz sayısı. */
function gurultu(hucre) {
  const g = Float32Array.from({ length: hucre * hucre }, rast);
  const y = (t) => t * t * (3 - 2 * t);
  return (px, py) => {
    const [x, z] = [(px / N) * hucre, (py / N) * hucre];
    const [i, j] = [Math.floor(x), Math.floor(z)];
    const [a, b] = [y(x - i), y(z - j)];
    const al = (u, v) => g[(v % hucre) * hucre + (u % hucre)];
    return (al(i, j) * (1 - a) + al(i + 1, j) * a) * (1 - b) + (al(i, j + 1) * (1 - a) + al(i + 1, j + 1) * a) * b;
  };
}
const katman = (...k) => {
  const f = k.map(([h, w]) => [gurultu(h), w]);
  const top = k.reduce((t, [, w]) => t + w, 0);
  return (x, y) => f.reduce((t, [g, w]) => t + g(x, y) * w, 0) / top;
};
async function yaz(ad, veri, kanal, kalite) {
  mkdirSync("public/doku", { recursive: true });
  const yol = `public/doku/${ad}.webp`;
  await sharp(Buffer.from(veri), { raw: { width: N, height: N, channels: kanal } }).webp({ quality: kalite }).toFile(yol);
  const o = veri.reduce((t, v) => t + v, 0) / veri.length / 255;
  console.log(yol, Math.round(statSync(yol).size / 1024), "KB · ortalama", o.toFixed(3));
}

// ---- Beton: bulutlanma, kum tanesi, gözenek, kılcal çatlak, akıntı lekesi ve 3 metrelik derz.
{
  const p = new Float32Array(N * N);
  const bulut = katman([4, 5], [9, 3], [22, 2], [60, 1]);
  const tane = katman([256, 2], [128, 1]);
  const leke = katman([3, 2], [7, 1]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const l = Math.max(0, leke(x, y) - 0.56) * 0.9;
    p[y * N + x] = 0.89 + (bulut(x, y) - 0.5) * 0.34 + (tane(x, y) - 0.5) * 0.17 - l;
  }
  const boya = (x, y, k) => { p[sar(Math.round(y)) * N + sar(Math.round(x))] *= k; };
  // Hava kabarcığı izleri.
  for (let i = 0; i < 900; i++) {
    const [x, y, r] = [rast() * N, rast() * N, 0.4 + rast() ** 4 * 2.4];
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (a * a + b * b <= r * r) boya(x + a, y + b, 0.72);
  }
  // Kılcal çatlaklar.
  for (let i = 0; i < 7; i++) {
    let [x, y, a] = [rast() * N, rast() * N, rast() * 6.28];
    for (let s = 0; s < 150 + rast() * 160; s++) {
      a += (rast() - 0.5) * 0.7;
      x += Math.cos(a); y += Math.sin(a);
      boya(x, y, 0.7); boya(x + 1, y, 0.88);
    }
  }
  // Derz.
  for (let i = 0; i < N; i++) for (const [d, k] of [[-2, 0.93], [-1, 0.66], [0, 0.55], [1, 0.7], [2, 1.06]]) {
    boya(i, N / 2 + d, k); boya(N / 2 + d, i, k);
  }
  // Dokusuz yüzeyler (çelik, cam) bu düz köşeyi okur.
  for (let y = -6; y < 7; y++) for (let x = -6; x < 7; x++) p[sar(y) * N + sar(x)] = 0.87;
  await yaz("beton", Uint8Array.from(p, (v) => Math.max(0, Math.min(255, v * 255))), 1, 72);
}

// ---- Çim: üst üste binen yapraklar; aralarda koyu toprak, uçlarda açık sarı-yeşil.
{
  const [r, g, b] = [0, 1, 2].map(() => new Float32Array(N * N).fill(0.27));
  const obek = katman([6, 3], [14, 2], [34, 1]);
  for (let i = 0; i < 30000; i++) {
    const [x0, y0] = [rast() * N, rast() * N];
    const o = obek(x0, y0);
    let a = -Math.PI / 2 + (rast() - 0.5) * 2.6;
    const boy = 5 + rast() * 9;
    const isik = 0.3 + (i / 30000) * 0.22 + (o - 0.5) * 0.55 + (rast() - 0.5) * 0.24;
    const sari = rast() < 0.07 ? 0.2 : (rast() - 0.5) * 0.08;
    let [x, y] = [x0, y0];
    for (let s = 0; s < boy; s++) {
      a += (rast() - 0.5) * 0.18;
      x += Math.cos(a); y += Math.sin(a);
      const k = sar(Math.round(y)) * N + sar(Math.round(x));
      const u = isik * (0.72 + (0.5 * s) / boy);
      r[k] = u * (1 + sari); g[k] = u; b[k] = u * (0.92 - sari);
    }
  }
  // Ortalama 0,5'e çekilir: çizimde iki katıyla çarpılınca sahanın rengi değişmez.
  const veri = new Uint8Array(N * N * 3);
  [r, g, b].forEach((k, c) => {
    const o = k.reduce((t, v) => t + v, 0) / k.length;
    k.forEach((v, i) => { veri[i * 3 + c] = Math.max(0, Math.min(255, (v / o) * 127.5)); });
  });
  await yaz("cim", veri, 3, 44);
}
