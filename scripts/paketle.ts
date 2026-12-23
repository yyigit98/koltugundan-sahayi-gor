/** Koltuk verisini tarayıcı için sıkıştırır; `npm run dev` ve `npm run build` öncesinde kendiliğinden çalışır. */
import { readFileSync, writeFileSync } from "node:fs";
import { paketle } from "../lib/paket.ts";

const yol = (ad: string) => new URL(`../data/${ad}`, import.meta.url);
writeFileSync(yol("paket.json"), JSON.stringify(paketle(JSON.parse(readFileSync(yol("bloklar.2026-27.json"), "utf8")))) + "\n");
