import { BufferAttribute, BufferGeometry, CanvasTexture, Float32BufferAttribute, SRGBColorSpace } from "three";
import type { Ag } from "@/lib/yapi";

/** Beton dokusunun bir karosu, metre. */
const KARO = 3;
/** Dokunun düz köşesi: dokusuz yüzeyler hep burayı okur. */
const DUZ = 0.004;

export function agdanGeometri(...aglar: Ag[]): BufferGeometry {
  const boy = aglar.reduce((t, a) => t + a.konum.length, 0);
  const konum = new Float32Array(boy);
  const renk = new Float32Array(boy);
  const dokulu = new Uint8Array(boy / 3).fill(1);
  let i = 0;
  for (const a of aglar) {
    konum.set(a.konum, i);
    renk.set(a.renk, i);
    if (a.dokulu) dokulu.set(a.dokulu, i / 3);
    i += a.konum.length;
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(konum, 3));
  g.setAttribute("color", new BufferAttribute(renk, 3));
  g.computeVertexNormals();
  // Doku, yüzeyin baktığı eksenden metre ölçüsüyle yansıtılır.
  const n = g.attributes.normal.array;
  const uv = new Float32Array((boy / 3) * 2).fill(DUZ);
  for (let v = 0; v < boy / 3; v++) {
    if (!dokulu[v]) continue;
    const o = v * 3;
    const [ax, ay, az] = [Math.abs(n[o]), Math.abs(n[o + 1]), Math.abs(n[o + 2])];
    uv[v * 2] = (ax > ay && ax > az ? konum[o + 2] : konum[o]) / KARO;
    uv[v * 2 + 1] = (ay >= ax && ay >= az ? konum[o + 2] : konum[o + 1]) / KARO;
  }
  g.setAttribute("uv", new BufferAttribute(uv, 2));
  return g;
}

/** Konum ve uv dizisinden dokulu yüzey. */
export function dokuluGeometri(y: { konum: number[]; uv: number[] }): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(y.konum, 3));
  g.setAttribute("uv", new Float32BufferAttribute(y.uv, 2));
  return g;
}

type P = [number, number, number];

/** Koltuk yerel uzayı: +z sahaya bakar, taban y = 0. */
function dortgenler(liste: [P, P, P, P][]): BufferGeometry {
  const g = new BufferGeometry();
  const konum = liste.flatMap(([a, b, c, d]) => [...a, ...b, ...c, ...a, ...c, ...d]);
  g.setAttribute("position", new Float32BufferAttribute(konum, 3));
  // Dip karanlık, üst kenar aydınlık: sıralar uzaktan da birbirinden ayrılır.
  g.setAttribute("color", new Float32BufferAttribute(konum.map((_, i) => 0.42 + 0.75 * Math.min(1, Math.max(0, (konum[i - (i % 3) + 1] - 0.34) / 0.56)) ** 1.3), 3));
  g.computeVertexNormals();
  return g;
}

const w = 0.21;
/** Kalkık oturak: boşken koltuk katlanır durur. */
const oturakOn: [P, P, P, P] = [[-w, 0.36, 0.04], [w, 0.36, 0.04], [w, 0.7, 0.13], [-w, 0.7, 0.13]];
const oturakUst: [P, P, P, P] = [[-w, 0.7, 0.13], [w, 0.7, 0.13], [w, 0.72, 0.06], [-w, 0.72, 0.06]];
const sirtOn: [P, P, P, P] = [[-w, 0.4, -0.12], [w, 0.4, -0.12], [w, 0.9, -0.23], [-w, 0.9, -0.23]];

/** Yakındaki bloklar: üst köşeleri kırık sırtlık ve katlanmış oturak, 18 üçgen. */
export const koltukYakin = () => dortgenler([
  oturakOn, oturakUst,
  [[w, 0.36, -0.03], [-w, 0.36, -0.03], [-w, 0.72, 0.06], [w, 0.72, 0.06]],
  [[-w, 0.4, -0.12], [w, 0.4, -0.12], [w, 0.8, -0.21], [-w, 0.8, -0.21]],
  [[-w, 0.8, -0.21], [w, 0.8, -0.21], [w - 0.05, 0.9, -0.23], [-w + 0.05, 0.9, -0.23]],
  [[w, 0.36, -0.17], [-w, 0.36, -0.17], [-w, 0.8, -0.26], [w, 0.8, -0.26]],
  [[w, 0.8, -0.26], [-w, 0.8, -0.26], [-w + 0.05, 0.9, -0.28], [w - 0.05, 0.9, -0.28]],
  [[-w + 0.05, 0.9, -0.23], [w - 0.05, 0.9, -0.23], [w - 0.05, 0.9, -0.28], [-w + 0.05, 0.9, -0.28]],
  [[w, 0.36, -0.12], [w, 0.36, -0.17], [w, 0.8, -0.26], [w, 0.8, -0.21]],
]);

/**
 * Oturulan yerin çevresindeki koltuk: kavisli sırtlık, yuvarlak üst köşeler, kalkık oturak.
 * Dokunun sol yarısı ön ve arka kabuğu, sağ yarısı oturağı boyar.
 */
export function koltukAyrintili(kabuk: boolean): BufferGeometry {
  const konum: number[] = [], uv: number[] = [], sira: number[] = [];
  const izgara = (f: (u: number, v: number) => P, nu: number, nv: number, doku: [number, number, number, number], ters = false) => {
    const ilk = konum.length / 3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const [u, v] = [i / nu, j / nv];
      konum.push(...f(u * 2 - 1, v));
      uv.push(doku[0] + (doku[2] - doku[0]) * u, doku[1] + (doku[3] - doku[1]) * v);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = ilk + j * (nu + 1) + i;
      const [b, c, e] = [a + 1, a + nu + 2, a + nu + 1];
      sira.push(...(ters ? [a, c, b, a, e, c] : [a, b, c, a, c, e]));
    }
  };
  // Üst tribünde sırt yumurta biçimli ve daha çukur bir kabuktur.
  const ust = (u: number) => 1 - (kabuk ? 0.24 * Math.abs(u) ** 2.6 : 0.15 * Math.abs(u) ** 5);
  const sirt = (geri: number) => (u: number, v: number): P => {
    const h = v * ust(u);
    // Bel desteği öne, ortası arkaya kavisli.
    return [u * (kabuk ? 0.17 + 0.045 * Math.sin(Math.PI * Math.min(1, h * 0.8 + 0.1)) : 0.212 - 0.012 * h), 0.38 + 0.56 * h, -0.1 - 0.13 * h + 0.022 * Math.sin(Math.PI * h) - (kabuk ? 0.055 : 0.03) * (1 - u * u) - geri];
  };
  const oturak = (geri: number) => (u: number, v: number): P => {
    const h = v * (1 - 0.08 * Math.abs(u) ** 4);
    return [u * (kabuk ? 0.185 : 0.205), 0.35 + (kabuk ? 0.29 : 0.37) * h, 0.03 + 0.1 * h + 0.03 * Math.sin(Math.PI * h) * (1 - 0.5 * u * u) - geri];
  };
  const kalin = (f: typeof sirt, k: number): ((u: number, v: number) => P) => (u, v) => {
    // Kenar şeridi: sol yan, üst ve sağ yan boyunca ön kabuğu arkaya bağlar.
    const t = (u + 1) * 1.5;
    const [x, y] = t < 1 ? [-1, t] : t < 2 ? [(t - 1) * 2 - 1, 1] : [1, 3 - t];
    return f(v * k)(x, y);
  };
  izgara(sirt(0), 6, 4, [0, 0, 0.5, 1]);
  izgara(sirt(0.045), 6, 2, [0, 0, 0.5, 1], true);
  izgara(kalin(sirt, 0.045), 15, 1, [0.02, 0.93, 0.48, 0.97]);
  izgara(oturak(0), 4, 3, [0.5, 0, 1, 1]);
  izgara(oturak(0.05), 2, 1, [0.5, 0, 1, 1], true);
  izgara(kalin(oturak, 0.05), 6, 1, [0.52, 0.93, 0.98, 0.97]);
  // Taşıyıcı ayaklar; kabuk koltuğun metal ayağı ayrıdır.
  if (!kabuk) for (const x of [-0.17, 0.17]) izgara((u, v) => [x + u * 0.018, v * 0.42, -0.02], 1, 1, [0.52, 0.01, 0.56, 0.04]);
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(konum, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(sira);
  g.computeVertexNormals();
  return g;
}

/** Koltuk rengiyle çarpılan gri doku: üstten ışık, kenar gölgesi, dikiş çizgisi ve oturak kavisi. */
export function koltukDokusu(kabuk: boolean): CanvasTexture {
  const B = 256;
  const t = document.createElement("canvas");
  [t.width, t.height] = [B * 2, B];
  const c = t.getContext("2d")!;
  for (const x of [0, B]) {
    const dikey = c.createLinearGradient(0, 0, 0, B);
    for (const [o, g] of [[0, 255], [0.1, 232], [0.55, 178], [1, 74]]) dikey.addColorStop(o, `rgb(${g} ${g} ${g})`);
    c.fillStyle = dikey;
    c.fillRect(x, 0, B, B);
    const yatay = c.createLinearGradient(x, 0, x + B, 0);
    for (const [o, a] of [[0, 0.45], [0.1, 0.08], [0.5, 0], [0.9, 0.08], [1, 0.45]]) yatay.addColorStop(o, `rgb(0 0 0 / ${a})`);
    c.fillStyle = yatay;
    c.fillRect(x, 0, B, B);
  }
  // Plastik taneciği ve ince çizikler.
  const p = c.getImageData(0, 0, B * 2, B);
  let tohum = 5;
  const rast = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < p.data.length; i += 4) {
    const k = 0.93 + rast() * 0.14;
    for (let j = 0; j < 3; j++) p.data[i + j] *= k;
  }
  c.putImageData(p, 0, 0);
  c.lineWidth = 1;
  for (let i = 0; i < 70; i++) {
    const [x, y, a] = [rast() * B * 2, rast() * B, rast() * 6.28];
    c.strokeStyle = `rgb(255 255 255 / ${0.04 + rast() * 0.12})`;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 26 * rast(), y + Math.sin(a) * 26 * rast()); c.stroke();
  }
  const cizgi = (renk: string, kay: number, yol: () => void) => { c.strokeStyle = renk; c.lineWidth = 3; c.save(); c.translate(0, kay); c.beginPath(); yol(); c.stroke(); c.restore(); };
  // Kabartma: koyu çizginin hemen altında açık bir çizgi.
  for (const [renk, kay] of [["rgb(0 0 0 / .4)", 0], ["rgb(255 255 255 / .3)", 3]] as const) {
    cizgi(renk, kay, () => { c.moveTo(20, 172); c.lineTo(B - 20, 172); });
    cizgi(renk, kay, () => c.arc(B / 2, 268, 92, Math.PI * 1.08, Math.PI * 1.92));
    cizgi(renk, kay, () => c.arc(B * 1.5, 250, 150, Math.PI * 1.2, Math.PI * 1.8));
  }
  if (kabuk) {
    // Oturağın altındaki iki metal çubuk ve sırttaki boş plaka.
    c.fillStyle = "rgb(255 255 255 / .55)";
    for (const x of [0.34, 0.6]) c.fillRect(B * (1 + x), 20, 13, B - 40);
    c.beginPath();
    c.ellipse(B / 2, 52, 17, 21, 0, 0, 7);
    c.fill();
  }
  const d = new CanvasTexture(t);
  d.colorSpace = SRGBColorSpace;
  return d;
}

/** Kabuk koltuğun metal ayakları ve menteşe çubuğu. */
export const metalAyak = () => dortgenler([-0.19, 0.17].flatMap((x): [P, P, P, P][] => [
  [[x, 0.02, 0.1], [x + 0.02, 0.02, 0.1], [x + 0.02, 0.42, 0.02], [x, 0.42, 0.02]],
  [[x, 0.4, -0.15], [x, 0.4, 0.08], [x, 0.43, 0.08], [x, 0.43, -0.15]],
]).concat([[[-0.19, 0.36, 0.09], [0.19, 0.36, 0.09], [0.19, 0.385, 0.09], [-0.19, 0.385, 0.09]]]));

/** Uzaktaki bloklar: 4 üçgen. */
export const koltukUzak = () => dortgenler([oturakOn, sirtOn]);

/** Oturağın önünden sırtın tepesine tek yüz. */
export const koltukCokUzak = () => dortgenler([[[-w, 0.36, 0.14], [w, 0.36, 0.14], [w, 0.88, -0.18], [-w, 0.88, -0.18]]]);

/** Koltuklar arasındaki beyaz kolçak. */
export const kolcak = () => dortgenler([
  [[0.21, 0.62, 0.2], [0.25, 0.62, 0.2], [0.25, 0.64, -0.16], [0.21, 0.64, -0.16]],
  [[0.21, 0.58, 0.2], [0.25, 0.58, 0.2], [0.25, 0.62, 0.2], [0.21, 0.62, 0.2]],
  [[0.21, 0.58, 0.2], [0.21, 0.58, -0.16], [0.21, 0.64, -0.16], [0.21, 0.62, 0.2]],
  [[0.25, 0.58, 0.2], [0.25, 0.58, -0.16], [0.25, 0.64, -0.16], [0.25, 0.62, 0.2]],
]);
