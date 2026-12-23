/**
 * Yapı modelini küçültüp içerik özetli adla yerleştirir: npm run model -- ham.glb
 * Model yalnızca loca katı, cephe, çatı ve kirişleri içermeli; 1 birim = 1 metre, merkez (0, 0, 0).
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SINIR = 1.5 * 1024 * 1024;
const kaynak = process.argv[2];
if (!kaynak) {
  console.error("Kullanım: npm run model -- ham.glb   (kaldırmak için: npm run model -- --kaldir)");
  process.exit(1);
}
const eskileriSil = () => readdirSync("public/models").filter((d) => /^stadyum\.[0-9a-f]+\.glb$/.test(d)).forEach((d) => rmSync(join("public/models", d)));
const kaydet = (url) => writeFileSync("data/model.json", JSON.stringify({ url }) + "\n");

if (kaynak === "--kaldir") {
  eskileriSil();
  kaydet(null);
  console.log("Model kaldırıldı, yapı koddan üretilecek.");
  process.exit(0);
}

const gecici = mkdtempSync(join(tmpdir(), "stadyum-"));
try {
  const cikti = join(gecici, "stadyum.glb");
  execFileSync("npx", ["gltf-transform", "optimize", kaynak, cikti,
    "--compress", "meshopt", "--texture-compress", "webp", "--texture-size", "1024"], { stdio: "inherit" });
  const veri = readFileSync(cikti);
  if (veri.length > SINIR) {
    console.error(`Model ${(veri.length / 1048576).toFixed(2)} MB; sınır 1,5 MB. Yerleştirilmedi.`);
    process.exitCode = 1;
  } else {
    const ad = `stadyum.${createHash("sha256").update(veri).digest("hex").slice(0, 10)}.glb`;
    eskileriSil();
    writeFileSync(join("public/models", ad), veri);
    kaydet(`/models/${ad}`);
    console.log(`public/models/${ad} · ${Math.round(veri.length / 1024)} KB. Yeniden derle: npm run build`);
  }
} finally {
  rmSync(gecici, { recursive: true, force: true });
}
