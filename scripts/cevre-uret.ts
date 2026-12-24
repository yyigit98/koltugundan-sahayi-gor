/**
 * Stadyumun çevresini OpenStreetMap verisinden üretir: npm run cevre
 *  - public/cevre/zemin*.webp: yol, su, yeşil alan, araç ve pişmiş gölgeler (tek düz görsel)
 *  - public/models/cevre.<özet>.bin: bina ağı ve ağaç konumları
 * Veri © OpenStreetMap katkıcıları (ODbL). Kat sayısı bilinmeyen binada yükseklik tahmindir.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { ShapeUtils, Vector2 } from "three";

type P = [number, number];
type Oge = { id: number; t: Record<string, string>; g: P[] };
const { ogeler }: { ogeler: Oge[] } = JSON.parse(readFileSync("data/osm/cevre.json", "utf8"));

/** Sahanın gerçek yeri ve yönü: OSM'deki saha dörtgeninden. +x kuzey ucu, +z Maraton. */
const [ENLEM, BOYLAM, KAY_E, KAY_N] = [40.9877, 29.0369, 3.25, -8.1];
const KX = Math.cos((ENLEM * Math.PI) / 180) * 111320;
const yer = ([la, lo]: P): P => {
  const [e, n] = [(lo - BOYLAM) * KX - KAY_E, (la - ENLEM) * 110950 - KAY_N];
  return [e * -0.4308 + n * 0.9024, e * 0.9024 + n * 0.4308];
};

/** Zemin görselinin yarı kenarı ve çevrenin silinerek bittiği yarıçap, metre. */
const YARI = 470;
const SON = 455;
/** Güneşin yatay kayması: gölge boyu = yükseklik × bu oran. Sahnedeki ışıkla aynı yön. */
const GOLGE: P = [90 / 160, 60 / 160];

let tohum = 77;
const rast = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;
const sec = <T,>(l: T[]) => l[Math.floor(rast() * l.length)];
const alan = (g: P[]) => g.reduce((t, [x, z], i) => { const [a, b] = g[(i + 1) % g.length]; return t + x * b - a * z; }, 0) / 2;
const icinde = ([x, z]: P, g: P[]) => {
  let v = false;
  for (let i = 0, j = g.length - 1; i < g.length; j = i++) if (g[i][1] > z !== g[j][1] > z && x < ((g[j][0] - g[i][0]) * (z - g[i][1])) / (g[j][1] - g[i][1]) + g[i][0]) v = !v;
  return v;
};
const stadda = ([x, z]: P, pay = 0) => Math.abs(x) < 101 + pay && Math.abs(z) < 84 + pay;
const kapaliHalka = (g: P[]) => (g.length > 1 && g[0][0] === g[g.length - 1][0] && g[0][1] === g[g.length - 1][1] ? g.slice(0, -1) : g);
const oge = (f: (t: Record<string, string>) => unknown) => ogeler.filter((o) => f(o.t)).map((o) => ({ ...o, n: o.g.map(yer) }));

// ---- Binalar
type Bina = { n: P[]; h: number; tip: string };
const binalar: Bina[] = [];
const meydan: P[][] = [];
for (const o of oge((t) => t.building)) {
  let n = kapaliHalka(o.n);
  if (n.length < 3) continue;
  const [mx, mz] = [0, 1].map((k) => n.reduce((t, p) => t + p[k], 0) / n.length);
  if (Math.hypot(mx, mz) > SON - 25) continue;
  if (o.t.building === "stadium" || n.some((p) => stadda(p))) { meydan.push(n); continue; }
  if (alan(n) < 0) n = n.reverse();
  if (Math.abs(alan(n)) < 18) continue;
  const kat = Number(o.t["building:levels"]);
  const a = alan(n);
  const tahmin = o.t.building === "roof" || o.t.building === "train_station" ? 2 : a < 90 ? 2 + rast() * 2 : a < 420 ? 3.4 + rast() * 2.4 : 3 + rast() * 3;
  binalar.push({ n, h: Number(o.t.height) || (kat > 0 ? kat : Math.round(tahmin)) * 3 + 1, tip: o.t.building });
}

// ---- Ağaçlar: yeşil alanlarda sık, bina aralarında seyrek; yol ve bina üstüne düşmez.
const GENIS: Record<string, number> = { trunk: 8, trunk_link: 6.5, primary: 10.5, primary_link: 6, secondary: 8, secondary_link: 6, tertiary: 8, residential: 6.5, living_street: 6, service: 4.5, busway: 7, pedestrian: 5 };
const yollar = oge((t) => t.highway in GENIS && t.tunnel !== "yes").map((o) => ({ ...o, w: GENIS[o.t.highway], kat: Number(o.t.layer) || 0 }));
const su = oge((t) => t.natural === "water").map((o) => kapaliHalka(o.n));
const yesil = oge((t) => ["park", "garden", "recreation_ground"].includes(t.leisure ?? t.landuse) || t.landuse === "grass" || t.natural === "wood").map((o) => kapaliHalka(o.n));
const otopark = oge((t) => t.amenity === "parking").map((o) => kapaliHalka(o.n));
const kapaliAlan = new Set<string>();
const G = 3;
const goz = (x: number, z: number) => `${Math.floor(x / G)},${Math.floor(z / G)}`;
for (const y of yollar) for (let i = 1; i < y.n.length; i++) {
  const [a, b] = [y.n[i - 1], y.n[i]];
  const boy = Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (let s = 0; s <= boy; s += 2) for (let u = -y.w / 2 - 2; u <= y.w / 2 + 2; u += 2) {
    const [dx, dz] = [(b[0] - a[0]) / boy, (b[1] - a[1]) / boy];
    kapaliAlan.add(goz(a[0] + dx * s - dz * u, a[1] + dz * s + dx * u));
  }
}
// Fenerin bahçesi ve heykellerin meydanı lib/peyzaj.ts'te çizilir; rastgele ağaç almaz.
const duzenli = ([x, z]: P) => Math.hypot(x - 178, z - 27) < 36 || Math.hypot(x - 29, z + 133) < 17;
const agaclar: { x: number; z: number; r: number }[] = [];
const agacDene = (x: number, z: number, r: number) => {
  const p: P = [x, z];
  if (agaclar.some((t) => Math.abs(t.x - x) < 6 && Math.hypot(t.x - x, t.z - z) < (t.r + r) * 0.62)) return;
  if (Math.hypot(x, z) > SON - 40 || duzenli(p) || stadda(p, 6) || kapaliAlan.has(goz(x, z)) || meydan.some((g) => icinde(p, g)) || su.some((g) => icinde(p, g)) || otopark.some((g) => icinde(p, g))) return;
  if (binalar.some((b) => Math.hypot(b.n[0][0] - x, b.n[0][1] - z) < 60 && (icinde(p, b.n) || b.n.some(([a, c]) => Math.hypot(a - x, c - z) < r)))) return;
  agaclar.push({ x, z, r });
};
for (const g of yesil) {
  const [x0, x1, z0, z1] = [Math.min(...g.map((p) => p[0])), Math.max(...g.map((p) => p[0])), Math.min(...g.map((p) => p[1])), Math.max(...g.map((p) => p[1]))];
  const deneme = Math.min(900, ((x1 - x0) * (z1 - z0)) / 55);
  for (let i = 0; i < deneme; i++) { const p: P = [x0 + rast() * (x1 - x0), z0 + rast() * (z1 - z0)]; if (icinde(p, g)) agacDene(p[0], p[1], 2.2 + rast() * 2.4); }
}
for (let i = 0; i < 1500; i++) { const [r, a] = [100 + rast() * (SON - 140), rast() * 6.283]; agacDene(Math.cos(a) * r, Math.sin(a) * r, 1.8 + rast() * 1.8); }
// Telefonda yalnızca baştaki kadarı çizilir: sıra karıştırılır ki seyrelme eşit dağılsın.
for (let i = agaclar.length - 1; i > 0; i--) { const j = Math.floor(rast() * (i + 1)); [agaclar[i], agaclar[j]] = [agaclar[j], agaclar[i]]; }
agaclar.length = Math.min(agaclar.length, 900);

// ---- Bina ağı
const konum: number[] = [], renk: number[] = [], uv: number[] = [], sira: number[] = [];
const DUVAR = ["#d9cfbd", "#cfc6b8", "#e2dbcd", "#c9bda9", "#d6d3cc", "#bfb8ad", "#dccbb0", "#c8ccd0"];
const KIREMIT = ["#a98762", "#b3936d", "#9c7c5b", "#bb9d79", "#a48a6c", "#8f7558"];
const TERAS = ["#aaa79f", "#b7b4ab", "#9d9b95", "#c1beb5"];
/** sRGB'den doğrusala: köşe renkleri doğrusal uzayda okunur. */
const rgb = (h: string, k = 1) => [1, 3, 5].map((i) => Math.round(255 * Math.min(1, ((parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2) * k)));
const kose = (x: number, y: number, z: number, r: number[], u = -1, v = -1) => { konum.push(Math.round(x * 10), Math.round(y * 10), Math.round(z * 10)); renk.push(...r); uv.push(Math.round(u * 10), Math.round(v * 10)); return konum.length / 3 - 1; };

function kirmaCati(b: Bina, r: number[]): boolean {
  // En uzun kenara hizalı kutu; bina kutuyu yeterince dolduruyorsa kırma çatı alır.
  let [uz, a] = [0, 0];
  b.n.forEach((p, i) => { const q = b.n[(i + 1) % b.n.length]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > uz) [uz, a] = [l, Math.atan2(q[1] - p[1], q[0] - p[0])]; });
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const y = b.n.map(([x, z]) => [x * c + z * s, -x * s + z * c]);
  let [x0, x1, z0, z1] = [Math.min(...y.map((p) => p[0])), Math.max(...y.map((p) => p[0])), Math.min(...y.map((p) => p[1])), Math.max(...y.map((p) => p[1]))];
  if (alan(b.n) / ((x1 - x0) * (z1 - z0)) < 0.8 || alan(b.n) > 650 || b.h > 24) return false;
  [x0, x1, z0, z1] = [x0 - 0.5, x1 + 0.5, z0 - 0.5, z1 + 0.5];
  const [en, boy] = [x1 - x0, z1 - z0];
  const h = b.h + Math.min(en, boy) * 0.2;
  const pay = Math.min(en, boy) / 2;
  const dun = (u: number, v: number, yy: number, k: number) => kose(u * c - v * s, yy, u * s + v * c, r.map((q) => Math.min(255, Math.round(q * k))));
  const [m1, m2]: [P, P] = en >= boy ? [[x0 + pay, (z0 + z1) / 2], [x1 - pay, (z0 + z1) / 2]] : [[(x0 + x1) / 2, z0 + pay], [(x0 + x1) / 2, z1 - pay]];
  const k = [dun(x0, z0, b.h, 0.92), dun(x1, z0, b.h, 0.92), dun(x1, z1, b.h, 0.92), dun(x0, z1, b.h, 0.92)];
  const [t1, t2] = [dun(...m1, h, 1.12), dun(...m2, h, 1.12)];
  if (en >= boy) sira.push(k[0], t1, t2, k[0], t2, k[1], k[1], t2, k[2], k[2], t2, t1, k[2], t1, k[3], k[3], t1, k[0]);
  else sira.push(k[0], t1, k[1], k[1], t1, t2, k[1], t2, k[2], k[2], t2, k[3], k[3], t2, t1, k[3], t1, k[0]);
  return true;
}
for (const b of binalar) {
  const d = sec(DUVAR);
  let u = Math.floor(rast() * 3);
  b.n.forEach((p, i) => {
    const q = b.n[(i + 1) % b.n.length];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    // Dip biraz koyu: binalar zemine oturmuş görünür.
    const [a, c] = [kose(p[0], 0, p[1], rgb(d, 0.62), u, 0), kose(q[0], 0, q[1], rgb(d, 0.62), u + l, 0)];
    const [e, f] = [kose(q[0], b.h, q[1], rgb(d), u + l, b.h), kose(p[0], b.h, p[1], rgb(d), u, b.h)];
    sira.push(a, e, c, a, f, e);
    u += l;
  });
  if (!kirmaCati(b, rgb(sec(KIREMIT)))) {
    const r = rgb(sec(TERAS));
    const ilk = konum.length / 3;
    b.n.forEach(([x, z]) => kose(x, b.h, z, r));
    for (const [i, j, k] of ShapeUtils.triangulateShape(b.n.map((p) => new Vector2(...p)), [])) sira.push(ilk + i, ilk + k, ilk + j);
  }
}

// ---- İkili dosya: [köşe, sıra, ağaç] sayıları, ardından diziler.
const nk = konum.length / 3;
if (nk > 65535) throw new Error(`16 bit sıraya sığmıyor: ${nk}`);
const parca = [
  new Uint32Array([nk, sira.length, agaclar.length]), new Int16Array(konum), new Int16Array(uv), new Uint16Array(sira),
  new Int16Array(agaclar.flatMap((t) => [t.x * 10, t.z * 10, t.r * 10].map(Math.round))), new Uint8Array(renk),
].map((a) => Buffer.from(a.buffer));
const bin = Buffer.concat(parca);
for (const f of readdirSync("public/models").filter((f) => f.startsWith("cevre."))) rmSync(`public/models/${f}`);
const ad = `/models/cevre.${createHash("sha256").update(bin).digest("hex").slice(0, 10)}.bin`;
writeFileSync(`public${ad}`, bin);
writeFileSync("data/cevre.json", JSON.stringify({ url: ad, yari: YARI }) + "\n");

// ---- Zemin görseli. Planda sağ -x, yukarı +z'dir.
const N = 2048;
const ol = N / (2 * YARI);
const X = ([x, z]: P) => `${((YARI - x) * ol).toFixed(1)},${((YARI - z) * ol).toFixed(1)}`;
const cok = (g: P[], ek: string) => `<polygon points="${g.map(X).join(" ")}" ${ek}/>`;
const ciz = (g: P[], w: number, r: string, ek = "") => `<polyline points="${g.map(X).join(" ")}" fill="none" stroke="${r}" stroke-width="${(w * ol).toFixed(1)}" stroke-linejoin="round" stroke-linecap="round" ${ek}/>`;
/** Yüksekliğin güneşe göre yere düşen gölgesi: taban, kaymış taban ve aradaki kenarlar. */
const golge = (g: P[], h: number) => {
  const k = g.map(([x, z]): P => [x + GOLGE[0] * h, z + GOLGE[1] * h]);
  return cok(k, "") + g.map((p, i) => { const j = (i + 1) % g.length; return cok([p, g[j], k[j], k[i]], ""); }).join("");
};
const siraliYol = [...yollar].sort((a, b) => a.kat - b.kat || a.w - b.w);
const buyuk = (t: string) => /trunk|primary|secondary/.test(t);
const araclar: string[] = [];
const ARAC = ["#f2f2ef", "#e4e6e8", "#2b2f36", "#8d949c", "#3d5a80", "#f0c419", "#c9cdd1", "#54606c"];
const arac = (x: number, z: number, a: number) => {
  const [cx, cy] = X([x, z]).split(",").map(Number);
  const d = (a * 180) / Math.PI + 180;
  araclar.push(`<g transform="translate(${cx} ${cy}) rotate(${d.toFixed(0)})"><rect x="-4.2" y="-1.5" width="10.6" height="5" rx="1.4" fill="#000" opacity=".3"/><rect x="-5" y="-2.1" width="10" height="4.3" rx="1.4" fill="${sec(ARAC)}"/><rect x="-1.9" y="-1.6" width="4.3" height="3.3" rx=".8" fill="#20262e" opacity=".75"/></g>`);
};
for (const y of yollar) {
  if (y.t.highway === "service" || y.t.highway === "pedestrian") continue;
  for (let i = 1; i < y.n.length; i++) {
    const [a, b] = [y.n[i - 1], y.n[i]];
    const boy = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [dx, dz] = [(b[0] - a[0]) / boy, (b[1] - a[1]) / boy];
    const yogun = buyuk(y.t.highway) ? 0.05 : 0.075;
    for (let s = 4; s < boy - 4; s += 6) if (rast() < yogun * 6) {
      const u = buyuk(y.t.highway) ? sec([-0.27, 0.27]) * y.w : sec([-1, 1]) * (y.w / 2 - 1.1);
      const p: P = [a[0] + dx * s - dz * u, a[1] + dz * s + dx * u];
      if (!stadda(p, 3)) arac(p[0], p[1], Math.atan2(dz, dx));
    }
  }
}
for (const g of otopark) {
  let [uz, a] = [0, 0];
  g.forEach((p, i) => { const q = g[(i + 1) % g.length]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > uz) [uz, a] = [l, Math.atan2(q[1] - p[1], q[0] - p[0])]; });
  const [c, s] = [Math.cos(a), Math.sin(a)];
  for (let i = -60; i < 60; i++) for (let j = -40; j < 40; j++) {
    const [u, v] = [i * 2.8, j * 8.5];
    const p: P = [g[0][0] + u * c - v * s, g[0][1] + u * s + v * c];
    if (icinde(p, g) && !stadda(p, 3) && rast() < 0.6) arac(p[0], p[1], a + Math.PI / 2);
  }
}
const stad: P[] = [[62, 85], [-62, 85], [-95, 76], [-103, 45], [-103, -45], [-95, -76], [-62, -85], [62, -85], [95, -76], [103, -45], [103, 45], [95, 76]];
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${N}" height="${N}"><defs>
<filter id="t" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="5" seed="4"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.5 0 0 0 -.62"/></filter>
<filter id="b"><feGaussianBlur stdDeviation="1.3"/></filter>
<radialGradient id="k" gradientUnits="userSpaceOnUse" cx="${N / 2}" cy="${N / 2}" r="${SON * ol}"><stop offset=".7" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient><mask id="m"><rect width="${N}" height="${N}" fill="url(#k)"/></mask></defs>
<g mask="url(#m)"><rect width="${N}" height="${N}" fill="#a5a496"/>
${yesil.map((g) => cok(g, 'fill="#6f8a4c"')).join("")}
${oge((t) => t.leisure === "pitch").map((o) => cok(kapaliHalka(o.n), 'fill="#5d8a4e" stroke="#dfe5d8" stroke-width="1"')).join("")}
<rect width="${N}" height="${N}" filter="url(#t)" opacity=".3"/>
${su.map((g) => cok(g, 'fill="#4c7689" stroke="#c3bfb2" stroke-width="5"')).join("")}${oge((t) => t.waterway).map((o) => ciz(o.n, 5, "#4c7689")).join("")}
${otopark.map((g) => cok(g, 'fill="#7e8286"')).join("")}${meydan.map((g) => cok(g, 'fill="#b4b2ab"')).join("")}${cok(stad.map(([x, z]): P => [x * 1.09, z * 1.1]), 'fill="#b4b2ab"')}
${oge((t) => t.railway).map((o) => ciz(o.n, 4, "#857c70") + ciz(o.n, 1.5, "#5b554d", 'stroke-dasharray="1.5 2.5"')).join("")}
${siraliYol.map((y) => ciz(y.n, y.w + 3, "#bdbab0")).join("")}${siraliYol.map((y) => ciz(y.n, y.w, buyuk(y.t.highway) ? "#5f646a" : "#74777a") + (buyuk(y.t.highway) ? ciz(y.n, 0.45, "#eceee9", 'stroke-dasharray="8 12" opacity=".85"') : "")).join("")}
${araclar.join("")}
<g fill="#0c1822" opacity=".42" filter="url(#b)"><g>${binalar.map((b) => golge(b.n, b.h)).join("")}${golge(stad, 40)}${agaclar.map((t) => { const [cx, cy] = X([t.x + GOLGE[0] * t.r * 1.3, t.z + GOLGE[1] * t.r * 1.3]).split(","); return `<circle cx="${cx}" cy="${cy}" r="${(t.r * ol).toFixed(1)}"/>`; }).join("")}</g></g>
</g></svg>`;
mkdirSync("public/cevre", { recursive: true });
const gorsel = await sharp(Buffer.from(svg)).png().toBuffer();
for (const [d, boy, q] of [["zemin", N, 68], ["zemin-kucuk", 1024, 66]] as const) {
  await sharp(gorsel).resize(boy).webp({ quality: q, alphaQuality: 60 }).toFile(`public/cevre/${d}.webp`);
  console.log(`${d}.webp`, Math.round(statSync(`public/cevre/${d}.webp`).size / 1024), "KB");
}
console.log(`${binalar.length} bina, ${sira.length / 3} üçgen, ${agaclar.length} ağaç, ${araclar.length} araç · ${ad} ${Math.round(bin.length / 1024)} KB`);
