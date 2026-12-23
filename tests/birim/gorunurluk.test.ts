import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { gozNoktasi, koltukKonumu, ortaKoltuk } from "../../lib/koltuk.ts";
import { donanimAgi, feneriumAgi } from "../../lib/donanim.ts";
import { locaAgi } from "../../lib/loca.ts";
import { sahaAyrintiAgi, tribunAyrintiAgi } from "../../lib/ayrinti.ts";
import type { LedVerisi, Nokta, StadyumVerisi } from "../../lib/tipler.ts";
import { catiAgi } from "../../lib/cati.ts";
import { catiKirisAgi, etkinPanolar, ledKasaAgi, panoCerceveAgi, panoYuzleri, tribunAgi, ustYapiAgi } from "../../lib/yapi.ts";

const veri: StadyumVerisi = JSON.parse(readFileSync(new URL("../../data/bloklar.2026-27.json", import.meta.url), "utf8"));
const led: LedVerisi = JSON.parse(readFileSync(new URL("../../data/led.json", import.meta.url), "utf8"));
const aglar = [tribunAgi(veri.bloklar), ustYapiAgi(), catiAgi(), catiKirisAgi(), panoCerceveAgi(etkinPanolar(led.panolar)), ledKasaAgi(led.seritler), tribunAyrintiAgi(veri.bloklar), sahaAyrintiAgi(), locaAgi(), feneriumAgi(veri.bloklar), donanimAgi(veri.bloklar)].map((a) => a.konum);

/** Möller-Trumbore: a'dan b'ye giden doğru parçası bir üçgene çarpıyor mu? */
function engel(a: Nokta, b: Nokta): boolean {
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  for (const k of aglar) {
    for (let i = 0; i < k.length; i += 9) {
      const ux = k[i + 3] - k[i], uy = k[i + 4] - k[i + 1], uz = k[i + 5] - k[i + 2];
      const vx = k[i + 6] - k[i], vy = k[i + 7] - k[i + 1], vz = k[i + 8] - k[i + 2];
      const px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx;
      const det = ux * px + uy * py + uz * pz;
      if (Math.abs(det) < 1e-9) continue;
      const tx = a[0] - k[i], ty = a[1] - k[i + 1], tz = a[2] - k[i + 2];
      const u = (tx * px + ty * py + tz * pz) / det;
      if (u < 0 || u > 1) continue;
      const qx = ty * uz - tz * uy, qy = tz * ux - tx * uz, qz = tx * uy - ty * ux;
      const v = (dx * qx + dy * qy + dz * qz) / det;
      if (v < 0 || u + v > 1) continue;
      const t = (vx * qx + vy * qy + vz * qz) / det;
      if (t > 1e-4 && t < 0.999) return true;
    }
  }
  return false;
}

test("denetim, araya giren duvarı yakalar", () => {
  assert.ok(engel([0, 20, 120], [0, 0, 0]));
});

test("her sıranın baş, orta ve son koltuğundan saha merkezi görünür", () => {
  const kapali: string[] = [];
  for (const b of veri.bloklar) for (const s of b.siralar) {
    for (const k of [s.ilkKoltuk, ortaKoltuk(s), s.ilkKoltuk + s.adet - 1]) {
      if (engel(gozNoktasi(koltukKonumu(s, k)), [0, 0.05, 0])) kapali.push(`${b.id} ${s.no}/${k}`);
    }
  }
  assert.deepEqual(kapali, []);
});

test("saha kenarı panoları ilk sıradan taç ve kale çizgisini kapatmaz", () => {
  const kapali: string[] = [];
  for (const b of veri.bloklar.filter((x) => x.kat === "alt")) {
    const s = b.siralar[0];
    const g = gozNoktasi(koltukKonumu(s, ortaKoltuk(s)));
    // Koltuğa en yakın çizgi noktası.
    const cizgi: Nokta = [Math.max(-52.5, Math.min(52.5, g[0])), 0.06, Math.max(-34, Math.min(34, g[2]))];
    if (engel(g, cizgi)) kapali.push(b.id);
  }
  assert.deepEqual(kapali, []);
});

test("tribüne serilen bayrak dışarı doğru yükselir ve altındaki koltuğun gözünü örtmez", () => {
  const serili = led.panolar.filter((p) => p.egim);
  assert.ok(serili.length > 0);
  const { konum: k } = panoYuzleri(serili);
  for (let i = 0; i < serili.length; i++) {
    const [alt, ust] = [k.slice(i * 12, i * 12 + 3), k.slice(i * 12 + 9, i * 12 + 12)];
    assert.ok(Math.abs(ust[0]) > Math.abs(alt[0]) && ust[1] > alt[1]);
    for (const s of veri.bloklar.find((b) => b.id === "kuzey-alt-k")!.siralar) {
      const t = (Math.abs(s.bas[0]) - Math.abs(alt[0])) / (Math.abs(ust[0]) - Math.abs(alt[0]));
      if (t >= 0 && t <= 1) assert.ok(alt[1] + (ust[1] - alt[1]) * t < s.bas[1] + 1.15, `sıra ${s.no}`);
    }
  }
});

test("kulenin yanındaki koltuklar da iki ceza noktasını görür", () => {
  const kapali: string[] = [];
  for (const b of veri.bloklar.filter((x) => x.kat === "ust")) for (const s of b.siralar) {
    for (const k of [s.ilkKoltuk, s.ilkKoltuk + s.adet - 1]) for (const x of [-41.5, 41.5]) {
      if (engel(gozNoktasi(koltukKonumu(s, k)), [x, 0.06, 0])) kapali.push(`${b.id} ${s.no}/${k} → ${x}`);
    }
  }
  assert.deepEqual(kapali, []);
});
