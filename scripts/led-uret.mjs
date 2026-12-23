/** Nötr LED (4096 × 160 px) ve pano görsellerini üretir: npm run led */
import { mkdirSync, statSync } from "node:fs";
import sharp from "sharp";

const G = 4096, Y = 160;
const yazi = (x) => `<text x="${x}" y="112" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="96" letter-spacing="10" fill="#ffd21f">KOLTUĞUNDAN SAHAYI GÖR</text>`;
const ok = (x, r) => `<path d="M${x} 0h60l70 80-70 80h-60l70-80z" fill="${r}"/>`;

const gorseller = {
  karsilama: `<rect width="${G}" height="${Y}" fill="#0a1f4d"/>${yazi(180)}${yazi(2228)}${[1720, 1840, 3768, 3888].map((x) => ok(x, "#ffd21f")).join("")}`,
  desen: `<rect width="${G}" height="${Y}" fill="#ffd21f"/>${Array.from({ length: 32 }, (_, i) => ok(i * 128, "#0a1f4d")).join("")}`,
};

async function yaz(yol, g, y, ic) {
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${g}" height="${y}">${ic}</svg>`)).webp({ quality: 82 }).toFile(yol);
  console.log(yol, Math.round(statSync(yol).size / 1024), "KB");
}
for (const [ad, ic] of Object.entries(gorseller)) await yaz(`public/led/${ad}.webp`, G, Y, ic);

mkdirSync("public/pano", { recursive: true });
const metin = (x, y, boy, renk, m, ek = "") => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="${boy}" fill="${renk}" ${ek}>${m}</text>`;
const [LACIVERT, SARI] = ["#0a1f4d", "#ffd21f"];

// Kale arkası reklam şeridi: gerçek marka yok, sektör adlı 12 temsili reklam.
const A = "#1b1f27";
const reklamlar = [
  ["#ffffff", "#1b3a6b", "OTOMOTİV", '<path d="M-52 16a52 52 0 0 1 104 0h-20a32 32 0 0 0-64 0z"/><circle cy="14" r="13"/>'],
  ["#ffffff", "#0b6e4f", "BANKA", '<path d="M0-44l54 28H-54zM-46-8h16v34h-16zM-8-8H8v34H-8zM30-8h16v34H30zM-54 32H54v10H-54z"/>'],
  ["#1446a0", "#ffffff", "HAVAYOLU", '<path d="M-60 20L60-34 14 34 0 12z"/>'],
  ["#ffffff", "#5b3216", "KAHVE", '<path d="M-36-20h64v30a24 24 0 0 1-24 24h-16a24 24 0 0 1-24-24zM32-12h12a14 14 0 0 1 0 28H32v-9h10a5 5 0 0 0 0-10H32z"/>'],
  ["#6a2fa0", "#ffffff", "TELEKOM", '<circle cy="26" r="9"/><path d="M-26 6a37 37 0 0 1 52 0l-9 9a24 24 0 0 0-34 0zM-46-14a65 65 0 0 1 92 0l-9 9a52 52 0 0 0-74 0z"/>'],
  ["#ffffff", A, "SPOR GİYİM", '<path d="M-56 30L20-36h24L-32 30zM-10 30l50-44h24L14 30z"/>'],
  ["#f28c00", "#ffffff", "KARGO", '<path d="M-50-26h58v44h-58zM14-10h22l16 16v12H14z"/><circle cx="-28" cy="26" r="11"/><circle cx="32" cy="26" r="11"/>'],
  ["#ffffff", "#0077b6", "SU", '<path d="M0-46c22 30 32 44 32 58a32 32 0 0 1-64 0c0-14 10-28 32-58z"/>'],
  ["#16181d", "#d9b45b", "SAAT", '<path d="M0-42a42 42 0 1 1-.1 0zM0-31a31 31 0 1 0 .1 0zM-4-22h8V2l16 10-5 7L-4 7z" fill-rule="evenodd"/>'],
  ["#ffffff", "#2a7d2e", "MARKET", '<path d="M-54-34h18l6 14h78L34 14h-56l-18-38h-14z"/><circle cx="-14" cy="28" r="9"/><circle cx="26" cy="28" r="9"/>'],
  ["#007a78", "#ffffff", "SİGORTA", '<path d="M0-44l40 14v22c0 26-18 42-40 50-22-8-40-24-40-50v-22z"/>'],
  ["#ffffff", "#e08a00", "ENERJİ", '<path d="M10-46l-42 52h26l-8 40L30-10H4z"/>'],
];
// Şerit kesintisiz ve beyazdır: 16 göz, 4096 × 156 px. Ortada tribün sloganı.
const goz = 4096 / 16;
const dizi = [0, 2, 4, 1, 6, 3, null, null, null, null, 7, 10, 5, 8, 9, 11];
await yaz("public/pano/reklam-seridi.webp", 4096, 156, `<rect width="4096" height="156" fill="#f7f8f9"/>${dizi.map((n, i) => {
  if (n === null) return "";
  const [zemin, renk, ad, ikon] = reklamlar[n];
  // Beyaz üstünde okunmayan açık renkli logolar kendi zemin rengini alır.
  const boya = renk === "#ffffff" ? zemin : renk;
  return `<g transform="translate(${i * goz + goz / 2} 60) scale(1.12)" fill="${boya}">${ikon}</g>${metin(i * goz + goz / 2, 146, 32, boya, ad)}`;
}).join("")}${metin(8 * goz, 108, 92, "#15181e", "Taraftarlık Hayattır")}`);

// Köşe kulesi: solda afiş (7,1 × 7,4 m), sağda skorbord (7,1 × 6,6 m). Skorbord gerçek bir maçı göstermez.
await yaz("public/pano/kule.webp", 1280, 640, `<defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#16357f"/><stop offset="1" stop-color="#060f2a"/></linearGradient></defs><rect width="640" height="640" fill="url(#g)"/><path d="M0 640L270 0h90L90 640zM150 640L420 0h30L180 640z" fill="${SARI}" fill-opacity=".9"/><path d="M0 430h640v210H0z" fill="#060f2a" fill-opacity=".82"/>${metin(320, 515, 76, SARI, "BU TRİBÜN")}${metin(320, 600, 76, "#fff", "SENİN")}<g transform="translate(640 0)"><rect width="640" height="640" fill="#060b18"/><rect width="640" height="130" fill="${LACIVERT}"/>${metin(320, 88, 62, SARI, "SAHAYI GÖR")}${metin(160, 260, 74, "#fff", "EV")}${metin(480, 260, 74, "#fff", "KONUK")}${metin(160, 452, 180, SARI, "0")}${metin(480, 452, 180, SARI, "0")}<path d="M320 205v270" stroke="#33415f" stroke-width="6"/>${metin(320, 588, 82, "#fff", "00:00")}</g>`);
await yaz("public/pano/stat-adi.webp", 1440, 100, `<rect width="1440" height="100" fill="#0b0d12"/>${metin(720, 72, 62, SARI, "ŞÜKRÜ SARACOĞLU STADYUMU", 'letter-spacing="6"')}${[60, 1380].map((x) => `<circle cx="${x}" cy="50" r="24" fill="none" stroke="${SARI}" stroke-width="5"/>`).join("")}`);
// Sol yarı sarı-lacivert, sağ yarı Türk bayrağı (3:2).
const yildiz = Array.from({ length: 10 }, (_, i) => { const [r, a] = [i % 2 ? 9.5 : 25, Math.PI + (i * Math.PI) / 5]; return `${(384 + 102 + r * Math.cos(a)).toFixed(1)},${(128 + r * Math.sin(a)).toFixed(1)}`; }).join(" ");
await yaz("public/pano/bayraklar.webp", 768, 256, `<rect width="384" height="256" fill="${SARI}"/>${[1, 3].map((i) => `<rect x="${i * 76.8}" width="76.8" height="256" fill="${LACIVERT}"/>`).join("")}<rect x="384" width="384" height="256" fill="#e30a17"/><circle cx="450" cy="128" r="64" fill="#fff"/><circle cx="466" cy="128" r="51" fill="#e30a17"/><polygon points="${yildiz}" fill="#fff" transform="translate(48 0)"/>`);

// Çatı yazısı: 13 × 2 göz, her göz bir harf. Saydam zemin.
mkdirSync("public/cati", { recursive: true });
const harf = (m, satir, boy) => [...m].map((h, i) => metin(i * 150 + 75, satir * 200 + 100 + boy * 0.36, boy, "#1d2632", h)).join("");
await yaz("public/cati/yazi.webp", 1950, 400, harf("MUSTAFA KEMAL", 0, 190) + harf("ATATÜRK", 1, 176));
