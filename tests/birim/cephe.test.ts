import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { coz, paketle } from "../../lib/cephe-dosya.ts";
import { adresOku, adresYaz } from "../../lib/adres.ts";
import { cepheAgi, cepheYazilari, CEPHE_ATLAS } from "../../lib/cephe.ts";
import { DIS_NOKTALAR } from "../../lib/noktalar.ts";
import { peyzajAgi } from "../../lib/peyzaj.ts";
import { sokakAgi } from "../../lib/sokak.ts";
import { disarida, disYol, genelKamera } from "../../lib/kamera.ts";

const nokta = ([x, y, z]: number[]) => ({ x, y, z });

test("dış cephe noktaları stadyumun dışında ve göz hizasında, cepheye bakar", () => {
  for (const n of DIS_NOKTALAR) {
    assert.ok(disarida(nokta(n.goz)), n.id);
    assert.ok(n.goz[1] > 1.5 && n.goz[1] < 2, n.id);
    assert.ok(Math.hypot(n.bak[0], n.bak[2]) < Math.hypot(n.goz[0], n.goz[2]), n.id);
  }
});

test("genel görünümden sokağa ve noktalar arasında kamera stadyumun içinden geçmez", () => {
  const hepsi = [genelKamera(1.2), genelKamera(0.6), ...DIS_NOKTALAR.map((n) => n.goz)];
  for (const a of hepsi) for (const b of hepsi) for (let i = 0; i <= 60; i++) {
    const p = disYol(a, b, i / 60);
    assert.ok(disarida(nokta(p)), `${a} → ${b}: ${p.map(Math.round)}`);
  }
});

test("dış cephe bağlantısı aynı noktayı açar, bilinmeyen nokta genel görünüme düşer", () => {
  for (const n of DIS_NOKTALAR) {
    const [yol, sorgu] = adresYaz(null, "cephe", n.id).split("?");
    assert.deepEqual(adresOku(yol, sorgu, () => undefined), { secim: null, mod: "cephe", nokta: n.id, hata: null });
  }
  assert.equal(adresOku("/stadyum", "nokta=yok", () => undefined).mod, "genel");
});

test("cephe ağı sonlu ve bütçede, tabelalar atlasın içinde", () => {
  const [cephe, sokak] = [cepheAgi().konum, sokakAgi().konum];
  for (const k of [cephe, sokak]) assert.ok(k.every(Number.isFinite));
  const ucgen = (cephe.length + sokak.length) / 9;
  assert.ok(ucgen < 26_000, String(ucgen));
  const peyzaj = peyzajAgi().konum;
  assert.ok(peyzaj.every(Number.isFinite));
  assert.ok(peyzaj.length / 9 < 10_000, String(peyzaj.length / 9));
  assert.ok(cepheYazilari().uv.every((v) => v >= 0 && v <= 1));
  const { boyut: [G, Y], ...parcalar } = CEPHE_ATLAS;
  for (const [x, y, en, boy] of Object.values(parcalar)) assert.ok(x + en <= G && y + boy <= Y);
});

test("yayındaki cephe dosyaları koddakiyle aynı ve doğru çözülüyor (değilse: npm run cephe)", () => {
  const kok = new URL("../../", import.meta.url);
  const d = JSON.parse(readFileSync(new URL("data/cephe.json", kok), "utf8"));
  const cephe = { ag: cepheAgi(), yazi: cepheYazilari() };
  const oku = (y: string) => new Uint8Array(readFileSync(new URL(`public${y}`, kok)));
  assert.ok(Buffer.compare(oku(d.cephe), paketle(cephe)) === 0);
  assert.ok(Buffer.compare(oku(d.sokak), paketle({ ag: sokakAgi(), yazi: { konum: [], uv: [] } })) === 0);
  assert.ok(Buffer.compare(oku(d.peyzaj), paketle({ ag: peyzajAgi(), yazi: { konum: [], uv: [] } })) === 0);
  const c = coz(oku(d.cephe).slice().buffer);
  assert.equal(c.ag.konum.length, cephe.ag.konum.length);
  assert.ok(c.ag.konum.every((v, i) => Math.abs(v - cephe.ag.konum[i]) < 0.0051));
  assert.ok(c.ag.renk.every((v, i) => Math.abs(v - Math.min(1, cephe.ag.renk[i])) < 0.005));
});
