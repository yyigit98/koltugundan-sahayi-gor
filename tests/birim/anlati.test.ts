import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { catiGucu, DURAK, kareBul, kareler, SON_KOLTUK } from "../../lib/anlati.ts";
import { KESIT, TRIBUN } from "../../lib/halka.ts";
import { gozNoktasi, koltukKonumu, koltukVar, siraBul } from "../../lib/koltuk.ts";
import { ac } from "../../lib/paket.ts";

const { bloklar } = ac(JSON.parse(readFileSync(new URL("../../data/paket.json", import.meta.url), "utf8")));
const sira = siraBul(bloklar.find((b) => b.id === SON_KOLTUK.blok)!, SON_KOLTUK.sira)!;
const goz = gozNoktasi(koltukKonumu(sira, SON_KOLTUK.koltuk));

test("tur gerçek bir koltukta biter", () => {
  assert.ok(koltukVar(sira, SON_KOLTUK.koltuk));
  const k = kareler(1.6, goz);
  assert.equal(k.length, DURAK);
  assert.deepEqual(kareBul(k, DURAK - 1).konum, goz);
});

test("kamera, kapalı çatının içinden geçmez", () => {
  for (const oran of [0.46, 1, 1.6, 2.2]) {
    const k = kareler(oran, goz);
    for (let t = 0; t <= DURAK - 1; t += 0.01) {
      const [x, y, z] = kareBul(k, t).konum;
      const catida = y > 38 && y < 52 && Math.abs(x) < TRIBUN.onX + KESIT.cati.sacakD && Math.abs(z) < TRIBUN.onZ + KESIT.cati.sacakD;
      if (catida) assert.ok(catiGucu(t) < 0.02, `oran ${oran}, t ${t.toFixed(2)}`);
    }
  }
});
