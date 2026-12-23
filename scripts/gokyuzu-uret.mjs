/**
 * Güneşli, parçalı bulutlu gökyüzü panoraması: npm run gokyuzu
 * Işık yüksek aralıkta hesaplanır, ekrana sığacak biçimde sıkıştırılıp kaydedilir. Yatayda 360°,
 * dikeyde ufkun 6° altından tepeye kadar. Güneş, sahnedeki yönlü ışıkla aynı yerdedir.
 */
import { statSync } from "node:fs";
import sharp from "sharp";

const [G, Y] = [2048, 640];
const ALT = -6;
const GUNES = [-90, 160, -60].map((v, _, a) => v / Math.hypot(...a));

const kar = (i, j) => { let h = (i * 374761393 + j * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const yum = (t) => t * t * (3 - 2 * t);
function gurultu(x, y) {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [a, b] = [yum(x - i), yum(y - j)];
  return (kar(i, j) * (1 - a) + kar(i + 1, j) * a) * (1 - b) + (kar(i, j + 1) * (1 - a) + kar(i + 1, j + 1) * a) * b;
}
function fbm(x, y, n) {
  let [t, w, s] = [0, 0.5, 0];
  for (let k = 0; k < n; k++) { t += gurultu(x, y) * w; s += w; w *= 0.52; [x, y] = [x * 1.62 - y * 1.21 + 7.3, x * 1.21 + y * 1.62 + 3.1]; }
  return t / s;
}
const basamak = (a, b, v) => yum(Math.min(1, Math.max(0, (v - a) / (b - a))));
const karis = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** Bulutun ham yüksekliği: iri öbekler, kenarlarında ince kıvrım. */
function ham(x, z) {
  const kay = fbm(x * 0.6 + 11, z * 0.6, 3);
  const obek = fbm(x + kay * 0.9, z + kay * 0.7 + 4, 7);
  const alan = fbm(x * 0.28 + 31, z * 0.28 + 9, 2);
  return obek * 0.78 + alan * 0.32;
}
const bulut = (x, z) => basamak(0.5, 0.72, ham(x, z));

const veri = Buffer.alloc(G * Y * 3);
for (let j = 0; j < Y; j++) {
  const el = ((90 - ((90 - ALT) * (j + 0.5)) / Y) * Math.PI) / 180;
  const [sy, cy] = [Math.sin(el), Math.cos(el)];
  for (let i = 0; i < G; i++) {
    // three.js küresinin uv düzeni: u = 0, -x yönüdür ve +z'ye doğru artar.
    const az = ((i + 0.5) / G) * 2 * Math.PI;
    const d = [-Math.cos(az) * cy, sy, Math.sin(az) * cy];
    const h = Math.max(0, sy);
    const g = Math.max(0, d[0] * GUNES[0] + d[1] * GUNES[1] + d[2] * GUNES[2]);
    let r = karis([0.74, 0.86, 0.97], [0.035, 0.15, 0.46], Math.pow(h, 0.46));
    r = r.map((v, k) => v + [1, 0.9, 0.72][k] * (0.22 * g ** 12 + 0.5 * g ** 90 + 2.5 * g ** 900) + (g > 0.99985 ? 30 : 0));
    if (sy > 0.01) {
      const u = 1.15 / (sy + 0.16);
      const [x, z] = [d[0] * u * 2.1, d[2] * u * 2.1];
      // Güneşin çevresi açık kalır.
      const y = bulut(x, z) * (1 - 0.9 * g ** 60);
      if (y > 0) {
        // Güneşe doğru üç adım: önünde ne kadar bulut varsa o kadar gölgede.
        let onde = 0;
        for (const s of [0.07, 0.16, 0.3]) onde += bulut(x + GUNES[0] * s * 1.6, z + GUNES[2] * s * 1.6);
        // Yüzey eğimi: güneşe bakan yamaç parlak, arkası gri; bulutun içi böyle kabarır.
        const h0 = ham(x, z);
        const egim = (h0 - ham(x + GUNES[0] * 0.09, z + GUNES[2] * 0.09)) * 7 + (h0 - ham(x + GUNES[0] * 0.3, z + GUNES[2] * 0.3)) * 2.4;
        const isik = Math.min(1.15, Math.max(0, Math.exp(-onde * 0.42) + egim));
        const kalin = y * y;
        const renk = karis([0.36, 0.42, 0.53], [1.55, 1.5, 1.42], isik * (1 - kalin * 0.25) + 0.12)
          .map((v) => v + (1 - y) * g ** 8 * 1.4);
        r = karis(r, renk, Math.min(1, y * 1.25) * basamak(0.01, 0.16, sy) * 0.96);
      }
    }
    // Sıkıştırma: parlaklar yumuşakça beyaza yaklaşır, sonra sRGB eğrisi.
    r.forEach((v, k) => {
      const t = (v * (1 + v / 9)) / (1 + v * 0.62);
      veri[(j * G + i) * 3 + k] = Math.round(255 * Math.min(1, t * 1.28) ** (1 / 2.2));
    });
  }
}
const yol = "public/doku/gokyuzu.webp";
await sharp(veri, { raw: { width: G, height: Y, channels: 3 } }).webp({ quality: 80 }).toFile(yol);
console.log(yol, Math.round(statSync(yol).size / 1024), "KB");
