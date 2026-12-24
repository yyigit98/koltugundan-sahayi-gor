/** LED (4096 × 160 px), pano ve tabela görsellerini üretir: npm run led */
import { mkdirSync, readFileSync, statSync } from "node:fs";
import sharp from "sharp";

const G = 4096, Y = 160;
/** Resmî PortalGrup logosu (portalgrup.com), 586 × 83 birim; renkleri ve oranı değiştirilmez. */
const LOGO = readFileSync("marka/portalgrup.svg", "utf8").replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
const logo = (orta, ust, en) => `<g transform="translate(${orta - en / 2} ${ust}) scale(${en / 586})">${LOGO}</g>`;
const slogan = (orta, taban, boy, renk) => `<text x="${orta}" y="${taban}" text-anchor="middle" font-family="Inter, Helvetica, Arial, sans-serif" font-weight="700" font-size="${boy}" fill="${renk}">People - Technology - Value</text>`;
// Görsel 20,48 m'de bir tekrar eder: iki kez logo ve slogan, aralarında marka renklerinde ince çizgi.
const ledIci = (zemin, yazi) => `<rect width="${G}" height="${Y}" fill="${zemin}"/>${[0, 2048].map((x) => `${logo(x + 480, 27, 748)}${slogan(x + 1496, 107, 77, yazi)}${[[964, "#0088C4"], [2020, "#91CC00"]].map(([c, r]) => `<rect x="${x + c}" y="34" width="8" height="92" rx="4" fill="${r}"/>`).join("")}`).join("")}`;

const gorseller = { portalgrup: ledIci("#050b1c", "#ffffff"), "portalgrup-acik": ledIci("#ffffff", "#12233f") };

async function yaz(yol, g, y, ic) {
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${g}" height="${y}">${ic}</svg>`)).webp({ quality: 82 }).toFile(yol);
  console.log(yol, Math.round(statSync(yol).size / 1024), "KB");
}
for (const [ad, ic] of Object.entries(gorseller)) await yaz(`public/led/${ad}.webp`, G, Y, ic);

mkdirSync("public/pano", { recursive: true });
const metin = (x, y, boy, renk, m, ek = "") => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="${boy}" fill="${renk}" ${ek}>${m}</text>`;
const [LACIVERT, SARI] = ["#0a1f4d", "#ffd21f"];

// Kale arkası reklam şeridi: 4096 × 156 px. 1024 piksellik gözlerde sırayla logo ve slogan;
// köşe parçaları yalnızca logolu gözü kullanır.
await yaz("public/pano/reklam-portalgrup.webp", 4096, 156, `<rect width="4096" height="156" fill="#f7f8f9"/>${[0, 2048].map((x) => logo(x + 512, 13, 900) + slogan(x + 1536, 104, 70, "#12233f")).join("")}`);

// Köşe kulesi: solda afiş (7,1 × 7,4 m), sağda skorbord (7,1 × 6,6 m). Skorbord gerçek bir maçı göstermez.
await yaz("public/pano/kule.webp", 1280, 640, `<defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#16357f"/><stop offset="1" stop-color="#060f2a"/></linearGradient></defs><rect width="640" height="640" fill="url(#g)"/><path d="M0 640L270 0h90L90 640zM150 640L420 0h30L180 640z" fill="${SARI}" fill-opacity=".9"/><path d="M0 430h640v210H0z" fill="#060f2a" fill-opacity=".82"/>${metin(320, 515, 76, SARI, "BU TRİBÜN")}${metin(320, 600, 76, "#fff", "SENİN")}<g transform="translate(640 0)"><rect width="640" height="640" fill="#060b18"/><rect width="640" height="130" fill="${LACIVERT}"/>${metin(320, 88, 62, SARI, "SAHAYI GÖR")}${metin(160, 260, 74, "#fff", "EV")}${metin(480, 260, 74, "#fff", "KONUK")}${metin(160, 452, 180, SARI, "0")}${metin(480, 452, 180, SARI, "0")}<path d="M320 205v270" stroke="#33415f" stroke-width="6"/>${metin(320, 588, 82, "#fff", "00:00")}</g>`);
await yaz("public/pano/stat-adi.webp", 1440, 100, `<rect width="1440" height="100" fill="#0b0d12"/>${metin(720, 72, 62, SARI, "CHOBANI STADYUMU", 'letter-spacing="6"')}${[60, 1380].map((x) => `<circle cx="${x}" cy="50" r="24" fill="none" stroke="${SARI}" stroke-width="5"/>`).join("")}`);
// Sol yarı sarı-lacivert, sağ yarı Türk bayrağı (3:2).
const yildiz = Array.from({ length: 10 }, (_, i) => { const [r, a] = [i % 2 ? 9.5 : 25, Math.PI + (i * Math.PI) / 5]; return `${(384 + 102 + r * Math.cos(a)).toFixed(1)},${(128 + r * Math.sin(a)).toFixed(1)}`; }).join(" ");
await yaz("public/pano/bayraklar.webp", 768, 256, `<rect width="384" height="256" fill="${SARI}"/>${[1, 3].map((i) => `<rect x="${i * 76.8}" width="76.8" height="256" fill="${LACIVERT}"/>`).join("")}<rect x="384" width="384" height="256" fill="#e30a17"/><circle cx="450" cy="128" r="64" fill="#fff"/><circle cx="466" cy="128" r="51" fill="#e30a17"/><polygon points="${yildiz}" fill="#fff" transform="translate(48 0)"/>`);

// Çatı yazısı: 13 × 2 göz, her göz bir harf. Saydam zemin.
mkdirSync("public/cati", { recursive: true });
const harf = (m, satir, boy) => [...m].map((h, i) => metin(i * 150 + 75, satir * 200 + 100 + boy * 0.36, boy, "#1d2632", h)).join("");
await yaz("public/cati/yazi.webp", 1950, 400, harf("MUSTAFA KEMAL", 0, 190) + harf("ATATÜRK", 1, 176));

// Dış cephe atlası: yerleri lib/cephe.ts içindeki CEPHE_ATLAS'ta. Kulüp arması kulübün izniyle kullanılır (README, Haklar).
const fenerium = (x, renk) => `<g transform="translate(${x} 0)">${[0, 1, 2].map((i) => `<rect x="${30 + i * 26}" y="26" width="16" height="98" fill="${i === 1 ? SARI : renk}"/>`).join("")}<text x="122" y="118" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="122" textLength="872" lengthAdjust="spacingAndGlyphs" fill="${renk}">FENERIUM</text></g>`;
/** Stadyum adı: gerçek tabeladaki gibi yuvarlak, kalın serifli "Chobani". Harfler özgün logo değil, benzer bir yazı tipidir. */
const chobani = (x, y, boy, renk, hiza = "middle") => `<g transform="translate(${x} ${y}) scale(.86 1)"><text text-anchor="${hiza}" font-family="Georgia, serif" font-weight="900" font-size="${boy}" fill="${renk}" stroke="${renk}" stroke-width="${boy * 0.05}" stroke-linejoin="round">Chobani</text></g>`;
const ANTRASIT = "#565a5f";
const ARMA = readFileSync("marka/fenerbahce.png").toString("base64");
const TAM_AD = "FENERBAHÇE ŞÜKRÜ SARACOĞLU SPOR KOMPLEKSİ";
/** Tek satır: "Chobani STADYUMU". */
const stadSatiri = (orta, taban, boy, renk) => chobani(orta - boy * 0.2, taban, boy, renk, "end") + `<text x="${orta + boy * 0.12}" y="${taban}" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="${boy * 0.78}" letter-spacing="${boy * 0.05}" fill="${renk}">STADYUMU</text>`;
const kutu = (x, zemin, m) => `<rect x="${x + 2}" y="254" width="252" height="72" fill="${zemin}"/>${metin(x + 128, 308, 50, "#ffffff", m)}`;
// Vitrin: aydınlık iç mekân, raflar ve formalı mankenler.
const manken = (x, a, b, cizgili) => `<g transform="translate(${x} 396)"><circle cx="0" cy="22" r="20" fill="#d9d4cb"/><path d="M-12 40h24v18h-24z" fill="#d9d4cb"/><path d="M-30 56h60l34 24-16 44-18-8v112h-60V116l-18 8-16-44z" fill="${a}"/>${cizgili ? [-24, -4, 16].map((c) => `<rect x="${c}" y="58" width="9" height="170" fill="${b}"/>`).join("") : `<path d="M-30 128h60v14h-60z" fill="${b}"/>`}<path d="M-32 228h64l6 66h-32l-6-34-6 34h-32z" fill="${b}"/><path d="M-26 294h16v68h-16zM10 294h16v68H10z" fill="#d9d4cb"/></g>`;
const vitrin = `<rect y="340" width="1024" height="440" fill="url(#ic)"/>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<circle cx="${70 + i * 126}" cy="360" r="7" fill="#fff6dc"/>`).join("")}${[0, 1, 2].map((s) => Array.from({ length: 34 }, (_, i) => `<rect x="${8 + i * 30}" y="${420 + s * 92}" width="20" height="62" fill="${["#14306b", SARI, "#e9ebee", "#1d2430"][(i * 5 + s * 3) % 4]}" opacity=".6"/>`).join("") + `<rect y="${414 + s * 92}" width="1024" height="5" fill="#8a8f98"/>`).join("")}<rect y="730" width="1024" height="50" fill="#4a4d55"/>${manken(110, SARI, LACIVERT, true)}${manken(260, "#f4f4f1", LACIVERT, false)}${manken(420, LACIVERT, SARI, true)}${manken(600, SARI, LACIVERT, false)}${manken(760, LACIVERT, SARI, false)}${manken(910, SARI, LACIVERT, true)}`;
const afis = `<rect x="1030" y="340" width="1012" height="440" fill="#0c2152"/>${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M${1030 + i * 150} 340h74l-150 440h-74z" fill="${SARI}" opacity="${i % 2 ? 0.95 : 0.35}" clip-path="url(#a)"/>`).join("")}`;
await yaz("public/pano/cephe.webp", 2048, 1536, `<defs><linearGradient id="ic" x2="0" y2="1"><stop stop-color="#e8dfc8"/><stop offset="1" stop-color="#6e675c"/></linearGradient><clipPath id="a"><rect x="1030" y="340" width="1012" height="440"/></clipPath></defs>
${fenerium(0, "#12275e")}${fenerium(1024, "#3448ff")}<g transform="translate(0 156)">${stadSatiri(470, 68, 78, "#1d2a4a")}</g>
${kutu(0, "#c4573d", "GİRİŞ")}${kutu(256, "#c4573d", "ÇIKIŞ")}${[29, 30, 31].map((n, i) => kutu(512 + i * 256, "#20304f", `KAPI ${n}`)).join("")}${["ALEX DE SOUZA", "LEFTER", "CAN BARTU"].map((m, i) => `<rect x="${1282 + i * 256}" y="254" width="252" height="72" fill="#5a4433"/>${metin(1408 + i * 256, 301, 27, "#e2b06a", m)}`).join("")}
${vitrin}${afis}<g transform="translate(0 782)"><rect width="2048" height="212" fill="${ANTRASIT}"/>${stadSatiri(940, 132, 150, "#fff")}${metin(1024, 190, 38, "#fff", TAM_AD, 'letter-spacing="3"')}</g>
<g transform="translate(0 1000)"><rect width="1060" height="500" fill="${ANTRASIT}"/>${chobani(530, 238, 250, "#fff")}${metin(530, 372, 128, "#fff", "STADYUMU", 'letter-spacing="14"')}<text x="530" y="446" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="37" fill="#fff">${TAM_AD}</text></g>
${[..."FENERBAHÇE"].map((h, i) => metin(1024 + 102 * i + 51, 156 + (h === "Ç" ? 64 : 74), h === "Ç" ? 66 : 78, "#2b3340", h, 'stroke="#2b3340" stroke-width="3"')).join("")}
${metin(1807, 1070, 74, "#e8722a", "MİGROS", 'letter-spacing="6"')}<rect x="1574" y="1102" width="252" height="72" fill="#5a4433"/>${metin(1700, 1149, 34, "#e2b06a", "EDA ERDEM")}<rect x="1574" y="1192" width="466" height="72" fill="#4d5a54"/>${metin(1807, 1237, 28, "#e6d9a8", "MUSTAFA KEMAL ATATÜRK")}
<g transform="translate(1316 1284)">${[-2, -1, 0, 1, 2].map((k) => { const [a, r] = [(k * 23 * Math.PI) / 180, 226]; return `<polygon transform="translate(${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}) rotate(${k * 23})" fill="${SARI}" points="${Array.from({ length: 10 }, (_, i) => { const [q, w] = [i % 2 ? 14.5 : 37, (i * Math.PI) / 5]; return `${(Math.sin(w) * q).toFixed(1)},${(-Math.cos(w) * q).toFixed(1)}`; }).join(" ")}"/>`; }).join("")}<image x="-178" y="-178" width="356" height="356" href="data:image/png;base64,${ARMA}"/></g>`);
