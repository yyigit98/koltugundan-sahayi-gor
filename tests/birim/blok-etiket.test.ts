import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { blokEtiketleri } from "../../lib/blok-etiket.ts";
import { GIRIS, KOLTUK_ARALIGI, MERDIVEN, uzaklik } from "../../lib/halka.ts";
import { blokGorunumu, blokKamera, genelKamera, HEDEF } from "../../lib/kamera.ts";
import type { Nokta, StadyumVerisi } from "../../lib/tipler.ts";

const { bloklar }: StadyumVerisi = JSON.parse(readFileSync(new URL("../../data/bloklar.2026-27.json", import.meta.url), "utf8"));
const etiketler = blokEtiketleri(bloklar);
const uzak = (p: Nokta) => uzaklik(p, HEDEF);

test("eksik blok yok: 71 bloğun hepsi dolu, etiketli ve etiketler üst üste değil", () => {
  assert.equal(bloklar.length, 71);
  assert.deepEqual(etiketler.map((e) => e.id), bloklar.map((b) => b.id));
  for (const b of bloklar) assert.ok(b.siralar.length && b.siralar.every((s) => s.adet > 0), b.id);
  etiketler.forEach((a, i) => etiketler.slice(i + 1).forEach((b) => {
    assert.ok(Math.hypot(a.yer[0] - b.yer[0], a.yer[2] - b.yer[2]) > 5, `${a.id} ${b.id}`);
  }));
});

test("tribün halkasında boşluk yok: komşu bloklar bitişik, üst katta yalnızca dört köşe kulesi açık", () => {
  for (const [kat, no, kuleler] of [["alt", 15, 0], ["ust", 15, 4]] as const) {
    // Veri çevre sırasıyla ilerler; her bloğun sonu bir sonrakinin başına merdiven kadar uzaktır.
    const l = bloklar.filter((b) => b.kat === kat);
    const siralar = l.map((b) => b.siralar.find((s) => s.no === no)!);
    const araliklar = siralar.map((s, i) => uzaklik(s.son, siralar[(i + 1) % l.length].bas));
    const genis = araliklar.flatMap((a, i) => (a > MERDIVEN + GIRIS.koltuk * KOLTUK_ARALIGI ? [`${l[i].id}→${l[(i + 1) % l.length].id} ${a.toFixed(1)}`] : []));
    assert.equal(genis.length, kuleler, genis.join(", "));
  }
});

test("etiketler tepeden bakınca görünür, tribünün arkasından bakınca gizlenir", () => {
  const gorunur = ({ yer, yon }: (typeof etiketler)[number], k: Nokta) => yon.reduce((t, n, i) => t + n * (k[i] - yer[i]), 0) > 0;
  for (const oran of [0.46, 1, 1.8]) assert.ok(etiketler.every((e) => gorunur(e, blokKamera(oran))));
  const arkadan: Nokta = [0, 120, -300];
  assert.ok(!gorunur(etiketler.find((e) => e.id === "fenerium-alt-e")!, arkadan));
  assert.ok(gorunur(etiketler.find((e) => e.id === "maraton-alt-e")!, arkadan));
});

test("blok görünümü yaklaşınca açılır, uzaklaşınca kapanır, sınırda titremez", () => {
  for (const oran of [0.46, 0.7, 1, 1.4, 2]) {
    const [genel, blok] = [uzak(genelKamera(oran)), uzak(blokKamera(oran))];
    assert.ok(!blokGorunumu(genel, oran, true), String(oran));
    assert.ok(blokGorunumu(blok, oran, false));
    const orta = blok + (genel - blok) * 0.55;
    for (const acik of [true, false]) assert.equal(blokGorunumu(orta, oran, acik), acik);
  }
});
