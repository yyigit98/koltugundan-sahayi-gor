import { type PerspectiveCamera, Spherical, Vector3 } from "three";

/**
 * Hedefin çevresinde dönen kamera: tek parmak veya fareyle döndürme, tekerlek ya da iki parmakla
 * yakınlaşma. Kullanmadığımız özellikler (kaydırma, atalet, klavye) olmadığı için hazır
 * OrbitControls'ten çok daha küçüktür; dönüş hızı ve sınırları onunla aynıdır.
 */
export class Yorunge {
  acik = true;
  hedef = new Vector3();
  uzaklik: [number, number] = [0, Infinity];
  egim: [number, number] = [0, Math.PI];
  yakinlasma = true;
  hiz = 1;
  private parmak = new Map<number, [number, number]>();
  private s = new Spherical();
  private v = new Vector3();
  private birak: () => void;

  constructor(private kamera: PerspectiveCamera, private el: HTMLElement, private degisti: () => void) {
    const olaylar: [string, (e: never) => void][] = [
      ["pointerdown", (e: PointerEvent) => {
        if (e.button) return;
        this.parmak.set(e.pointerId, [e.clientX, e.clientY]);
        el.setPointerCapture(e.pointerId);
      }],
      ["pointermove", this.oynat],
      ...["pointerup", "pointercancel"].map((ad): [string, (e: PointerEvent) => void] => [ad, (e) => this.parmak.delete(e.pointerId)]),
      ["wheel", (e: WheelEvent) => {
        if (!this.acik || !this.yakinlasma) return;
        e.preventDefault();
        this.uygula(0, 0, 0.95 ** (-Math.sign(e.deltaY) * Math.min(3, Math.abs(e.deltaY * (e.deltaMode ? 16 : 1)) * 0.01)));
      }],
    ];
    olaylar.forEach(([ad, f]) => el.addEventListener(ad, f as EventListener, { passive: false }));
    this.birak = () => olaylar.forEach(([ad, f]) => el.removeEventListener(ad, f as EventListener));
  }

  private oynat = (e: PointerEvent) => {
    const once = this.parmak.get(e.pointerId);
    if (!once) return;
    const oteki = [...this.parmak].find(([id]) => id !== e.pointerId)?.[1];
    this.parmak.set(e.pointerId, [e.clientX, e.clientY]);
    if (!this.acik) return;
    if (oteki) {
      const boy = (p: [number, number]) => Math.hypot(p[0] - oteki[0], p[1] - oteki[1]) || 1;
      if (this.yakinlasma) this.uygula(0, 0, boy(once) / boy([e.clientX, e.clientY]));
      return;
    }
    const k = (2 * Math.PI * this.hiz) / this.el.clientHeight;
    this.uygula((e.clientX - once[0]) * k, (e.clientY - once[1]) * k, 1);
  };

  /** Kamerayı sınırların içine alıp hedefe çevirir. */
  uygula(yatay = 0, dikey = 0, oran = 1) {
    const { s, v, kamera, hedef } = this;
    const sinir = (x: number, [a, b]: [number, number]) => Math.min(b, Math.max(a, x));
    s.setFromVector3(v.copy(kamera.position).sub(hedef));
    s.theta -= yatay;
    s.phi = sinir(s.phi - dikey, this.egim);
    s.radius = sinir(s.radius * oran, this.uzaklik);
    kamera.position.copy(hedef).add(v.setFromSpherical(s));
    kamera.lookAt(hedef);
    this.degisti();
  }

  dispose() {
    this.birak();
  }
}
