import { type Camera, Vector3 } from "three";
import { blokEtiketleri } from "@/lib/blok-etiket";
import { SAHA } from "@/lib/halka";
import { CEVRE } from "@/lib/kamera";
import { bloklar } from "@/lib/veri";

/** Her tribünün dışa bakan yönü. */
const YON = { maraton: [0, 1], fenerium: [0, -1], kuzey: [1, 0], guney: [-1, 0] } as const;
const v = new Vector3();
const PAY = 14;
/** Adların boyu; her karede ölçmek sayfayı yeniden yerleştirir. Ekran genişliği değişince yenilenir. */
const boylar = new WeakMap<HTMLElement, [en: number, w: number, h: number]>();

const ekranaCevir = (kamera: Camera, en: number, boy: number) => (x: number, y: number, z: number): [number, number] => {
  v.set(x, y, z).project(kamera);
  return [((v.x + 1) * en) / 2, ((1 - v.y) * boy) / 2];
};

const etiketler = blokEtiketleri(bloklar);

/** Blok harflerini blokların üstüne koyar; arkası dönük tribünün harfini gizler. */
export function blokAdlariYerlestir(kamera: Camera, en: number, boy: number) {
  const ekran = ekranaCevir(kamera, en, boy);
  const { x: kx, y: ky, z: kz } = kamera.position;
  for (const { id, yer: [x, y, z], yon, ara } of etiketler) {
    const el = document.getElementById(`blok-${id}`);
    if (!el) return;
    const [a, b] = ekran(x, y, z);
    const metre = Math.abs(ekran(x + 1, y, z)[0] - a) + Math.abs(ekran(x, y, z + 1)[0] - a);
    // Loca adları iki kat arasındaki dar aralıkta durur; küçük ekranda ancak yaklaşınca sığar.
    const gorunur = (kx - x) * yon[0] + (ky - y) * yon[1] + (kz - z) * yon[2] > 0 && (!ara || metre > 3);
    el.style.transform = `translate(${a.toFixed(1)}px, ${b.toFixed(1)}px) translate(-50%, -50%)`;
    el.style.visibility = gorunur ? "" : "hidden";
    // Yalnızca değişince yazılır: yazı boyu her karede sayfayı yeniden yerleştirmesin.
    const punto = `${Math.round(Math.min(22, Math.max(11, metre * 3.8)) * (ara ? 0.8 : 1))}px`;
    if (el.style.fontSize !== punto) el.style.fontSize = punto;
    // Köşedeki tribün adı da dar ekranda kalkar.
    const dar = String(metre < 3.4);
    if (el.dataset.dar !== dar) el.dataset.dar = dar;
  }
}

/**
 * Tribün adlarını stadyumun ekrandaki siluetinin hemen dışına koyar. Yakınlaşınca ada yer
 * kalmazsa gizler; React'i yeniden çalıştırmaz. Blok görünümünde adlar sahanın kenarına iner.
 */
export function adlariYerlestir(kamera: Camera, en: number, boy: number, sahada = false) {
  const ekran = ekranaCevir(kamera, en, boy);
  let noktalar: [number, number][] | null = null;
  for (const [ad, [x, z]] of Object.entries(YON)) {
    const el = document.getElementById(`ad-${ad}`);
    if (!el) return;
    let olcu = boylar.get(el);
    if (olcu?.[0] !== en) boylar.set(el, (olcu = [en, el.offsetWidth / 2, el.offsetHeight / 2]));
    const [, w, h] = olcu;
    if (sahada) {
      const [a, b] = ekran(x * (SAHA.boy / 2 - 9), 0, z * (SAHA.en / 2 - 5));
      el.style.transform = `translate(${Math.round(a - w)}px, ${Math.round(b - h)}px)`;
      el.style.opacity = "1";
      el.style.pointerEvents = "auto";
      continue;
    }
    noktalar ??= CEVRE.map((p) => ekran(...p));
    const [ox, oy] = ekran(0, 20, 0);
    const [hx, hy] = ekran(x * 100, 20, z * 82);
    const uzun = Math.hypot(hx - ox, hy - oy) || 1;
    const [dx, dy] = [(hx - ox) / uzun, (hy - oy) / uzun];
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
