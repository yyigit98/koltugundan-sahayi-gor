import { type Camera, Vector3 } from "three";
import { CEVRE } from "@/lib/kamera";

/** Her tribünün dışa bakan yönü. */
const YON = { maraton: [0, 1], fenerium: [0, -1], kuzey: [1, 0], guney: [-1, 0] } as const;
const v = new Vector3();
const PAY = 14;
/** Adların boyu; her karede ölçmek sayfayı yeniden yerleştirir. Ekran genişliği değişince yenilenir. */
const boylar = new WeakMap<HTMLElement, [en: number, w: number, h: number]>();

/**
 * Tribün adlarını stadyumun ekrandaki siluetinin hemen dışına koyar. Yakınlaşınca ada yer
 * kalmazsa gizler; React'i yeniden çalıştırmaz.
 */
export function adlariYerlestir(kamera: Camera, en: number, boy: number) {
  const ekran = (x: number, y: number, z: number): [number, number] => {
    v.set(x, y, z).project(kamera);
    return [((v.x + 1) * en) / 2, ((1 - v.y) * boy) / 2];
  };
  let noktalar: [number, number][] | null = null;
  for (const [ad, [x, z]] of Object.entries(YON)) {
    const el = document.getElementById(`ad-${ad}`);
    if (!el) return;
    noktalar ??= CEVRE.map((p) => ekran(...p));
    const [ox, oy] = ekran(0, 20, 0);
    const [hx, hy] = ekran(x * 100, 20, z * 82);
    const uzun = Math.hypot(hx - ox, hy - oy) || 1;
    const [dx, dy] = [(hx - ox) / uzun, (hy - oy) / uzun];
    let olcu = boylar.get(el);
    if (olcu?.[0] !== en) boylar.set(el, (olcu = [en, el.offsetWidth / 2, el.offsetHeight / 2]));
    const [, w, h] = olcu;
    // Siluetin bu yöndeki en uç noktası ve yazının aynı yöndeki yarı boyu.
    const uc = Math.max(...noktalar.map(([a, b]) => (a - ox) * dx + (b - oy) * dy)) + Math.abs(dx) * w + Math.abs(dy) * h + PAY;
    const [ix, iy] = [ox + dx * uc, oy + dy * uc];
    const [px, py] = [Math.min(en - w - 4, Math.max(w + 4, ix)), Math.min(boy - h - 4, Math.max(h + 4, iy))];
    // Sağ üst köşede düğmeler var.
    const y = px + w > en - 180 ? Math.max(py, 64 + h) : py;
    const kayma = Math.hypot(px - ix, y - iy);
    const sigmaz = kayma > Math.max(70, en * 0.32);
    el.style.transform = `translate(${Math.round(px - w)}px, ${Math.round(y - h)}px)`;
    el.style.opacity = sigmaz ? "0" : "1";
    el.style.pointerEvents = sigmaz ? "none" : "auto";
  }
}
