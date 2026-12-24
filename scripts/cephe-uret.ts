/**
 * Dış cepheyi ve sokağı önceden hesaplar: npm run cephe
 * lib/cephe.ts, lib/sokak.ts veya lib/peyzaj.ts değişince yeniden çalıştır; `npm test` eski kalan dosyayı yakalar.
 */
import { createHash } from "node:crypto";
import { readdirSync, rmSync, writeFileSync } from "node:fs";
import { cepheAgi, cepheYazilari } from "../lib/cephe.ts";
import { paketle } from "../lib/cephe-dosya.ts";
import { peyzajAgi } from "../lib/peyzaj.ts";
import { sokakAgi } from "../lib/sokak.ts";

for (const f of readdirSync("public/models").filter((f) => /^(cephe|sokak|peyzaj)\./.test(f))) rmSync(`public/models/${f}`);
const yaz = (ad: string, b: Uint8Array) => {
  const yol = `/models/${ad}.${createHash("sha256").update(b).digest("hex").slice(0, 10)}.bin`;
  writeFileSync(`public${yol}`, b);
  console.log(yol, Math.round(b.length / 1024), "KB");
  return yol;
};
writeFileSync("data/cephe.json", JSON.stringify({
  cephe: yaz("cephe", paketle({ ag: cepheAgi(), yazi: cepheYazilari() })),
  peyzaj: yaz("peyzaj", paketle({ ag: peyzajAgi(), yazi: { konum: [], uv: [] } })),
  sokak: yaz("sokak", paketle({ ag: sokakAgi(), yazi: { konum: [], uv: [] } })),
}) + "\n");
