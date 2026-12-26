import assert from "node:assert/strict";
import { test } from "node:test";
import { PerspectiveCamera } from "three";
import { Yorunge } from "../../components/sahne/yorunge.ts";

type Olay = { deltaY?: number; deltaMode?: number; preventDefault?: () => void; pointerId: number; clientX: number; clientY: number; timeStamp: number; button: number; pointerType: string };

function kur() {
  const dinle = new Map<string, (e: Olay) => void>();
  const kareler: (() => void)[] = [];
  Object.assign(globalThis, {
    matchMedia: () => ({ matches: false }),
    requestAnimationFrame: (f: () => void) => kareler.push(f),
    cancelAnimationFrame: () => { kareler.length = 0; },
  });
  const el = { clientHeight: 500, setPointerCapture() {}, addEventListener: (ad: string, f: (e: Olay) => void) => dinle.set(ad, f), removeEventListener() {} };
  const kamera = new PerspectiveCamera(38, 0.8);
  kamera.position.set(0, 300, -300);
  const y = new Yorunge(kamera, el as unknown as HTMLElement, () => {});
  y.hedef.set(0, 6, 0);
  let zaman = 0;
  const olay = (ad: string, id: number, x: number, yy: number) => dinle.get(ad)!({ pointerId: id, clientX: x, clientY: yy, timeStamp: (zaman += 16), button: 0, pointerType: "touch" });
  const tekerlek = (deltaY: number) => dinle.get("wheel")!({ deltaY, deltaMode: 0, preventDefault() {}, pointerId: 0, clientX: 0, clientY: 0, timeStamp: zaman, button: 0, pointerType: "mouse" });
  return { kamera, y, olay, tekerlek, kareler };
}
type Kurulum = ReturnType<typeof kur>;

/** İki parmağı aralarındaki uzaklığı `kat` katına çıkararak açar. */
function ac({ olay }: Kurulum, kat: number) {
  olay("pointerdown", 1, 180, 250);
  olay("pointerdown", 2, 220, 250);
  for (let i = 1; i <= 20; i++) {
    const r = 20 * (1 + ((kat - 1) * i) / 20);
    olay("pointermove", 1, 200 - r, 250);
    olay("pointermove", 2, 200 + r, 250);
  }
  olay("pointerup", 1, 0, 0);
  olay("pointerup", 2, 0, 0);
}

test("iki parmak genel görünümde yaklaştırır ama stadyumun içine sokmaz", () => {
  const k = kur();
  Object.assign(k.y, { disari: 150, uzaklik: [0, 600], egim: [0.05, Math.PI / 2 - 0.05] });
  const once = k.kamera.position.length();
  ac(k, 1.4);
  assert.ok(k.kamera.position.length() < once * 0.8);
  ac(k, 12);
  assert.ok(Math.abs(k.kamera.position.length() - 150) < 1, String(k.kamera.position.length()));
});

test("hedef kaydırılınca da kamera stadyumun dışında kalır, hedef ortadan uzaklaşmaz", () => {
  const k = kur();
  Object.assign(k.y, { disari: 150, uzaklik: [0, 600], egim: [0.05, Math.PI / 2 - 0.05] });
  k.y.uygula(0, 0, 0.1);
  for (const [dx, dy] of [[900, 0], [0, 900], [-1800, 0], [0, -1800]]) {
    k.y.uygula(0, 0, 1, dx, dy);
    k.y.uygula(1.3, 0, 0.5);
    assert.ok(Math.hypot(k.y.hedef.x, k.y.hedef.z) <= 70.01);
    assert.ok(k.kamera.position.length() >= 149.9);
    assert.ok(k.kamera.position.toArray().every(Number.isFinite));
  }
});

test("koltukta iki parmak görüş açısını daraltır, gözü yerinden oynatmaz", () => {
  const k = kur();
  k.kamera.fov = 74;
  Object.assign(k.y, { fov: [20, 74], uzaklik: [0, 1], egim: [0.3, Math.PI - 0.5] });
  k.y.hedef.copy(k.kamera.position).add({ x: 0, y: -0.03, z: 0.04 });
  const once = k.kamera.position.clone();
  ac(k, 2);
  assert.ok(Math.abs(k.kamera.fov - 37) < 1, String(k.kamera.fov));
  ac(k, 9);
  assert.equal(k.kamera.fov, 20);
  assert.ok(k.kamera.position.distanceTo(once) < 0.01);
});

test("parmak savrulunca dönüş sürer ve durur; durup bırakınca savrulmaz", async () => {
  const k = kur();
  Object.assign(k.y, { uzaklik: [0, 600] });
  k.olay("pointerdown", 1, 100, 250);
  for (let i = 1; i <= 6; i++) k.olay("pointermove", 1, 100 + i * 15, 250);
  k.olay("pointerup", 1, 190, 250);
  const birakinca = k.kamera.position.clone();
  let kare = 0;
  while (k.kareler.length && kare < 400) { await new Promise((r) => setTimeout(r, 12)); k.kareler.shift()!(); kare++; }
  assert.ok(k.kamera.position.distanceTo(birakinca) > 5);
  assert.ok(kare < 400, "dönüş kendiliğinden durmalı");

  k.olay("pointerdown", 1, 100, 250);
  k.olay("pointermove", 1, 140, 250);
  for (let i = 0; i < 6; i++) k.olay("pointermove", 9, 0, 0);
  k.olay("pointerup", 1, 140, 250);
  assert.equal(k.kareler.length, 0);
});

test("tekerlek görüntüyü zıplatmaz: tıklar birikir, karelere yayılır ve aynı yere varır", async () => {
  const k = kur();
  Object.assign(k.y, { uzaklik: [0, 2000], egim: [0, Math.PI] });
  const uzak = () => k.kamera.position.distanceTo(k.y.hedef);
  const bas = uzak();
  for (let i = 0; i < 3; i++) k.tekerlek(-100);
  assert.equal(uzak(), bas, "tık anında sıçrama olmamalı");
  let [onceki, kare, enBuyuk] = [bas, 0, 0];
  while (k.kareler.length && kare < 200) {
    await new Promise((r) => setTimeout(r, 12));
    k.kareler.shift()!();
    enBuyuk = Math.max(enBuyuk, onceki / uzak());
    onceki = uzak();
    kare++;
  }
  assert.ok(Math.abs(uzak() - bas * 0.95 ** 3) < 0.5, String(uzak() / bas));
  assert.ok(kare > 8 && kare < 200 && enBuyuk < 1.06, `${kare} kare, en büyük adım ${enBuyuk}`);
});
