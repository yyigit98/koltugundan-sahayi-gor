import { MathUtils, type PerspectiveCamera, Spherical, Vector3 } from "three";

type Nokta = [number, number];
const { clamp } = MathUtils;
/** Hedef, stadyumun ortasından en çok bu kadar kaydırılabilir (metre). */
const KAYMA = 70;

/**
 * Hedefin çevresinde dönen kamera. Tek parmak veya fare döndürür, parmak bırakılınca dönüş
 * yavaşlayarak durur; tekerlek ya da iki parmak yakınlaştırır, iki parmak birlikte kaydırır.
 * Hazır OrbitControls'ten çok daha küçüktür.
 */
export class Yorunge {
  acik = true;
  hedef = new Vector3();
  uzaklik: Nokta = [0, Infinity];
  egim: Nokta = [0, Math.PI];
  /** Doluysa yakınlaşma kamerayı oynatmaz, görüş açısını bu aralıkta değiştirir. */
  fov: Nokta | null = null;
  /** Kamera orijine bundan fazla yaklaşmaz: stadyumun içine ve çatısına girmez. */
  disari = 0;
  hiz = 1;
  private parmak = new Map<number, Nokta>();
  private s = new Spherical();
  private v = new Vector3();
  private ivme: Nokta = [0, 0];
  /** Tekerlekten kalan yakınlaşma, oranın logaritması. */
  private yakin = 0;
  private son = 0;
  private kare = 0;
  private birak: () => void;

  private kamera: PerspectiveCamera;
  private el: HTMLElement;
  private degisti: () => void;

  constructor(kamera: PerspectiveCamera, el: HTMLElement, degisti: () => void) {
    [this.kamera, this.el, this.degisti] = [kamera, el, degisti];
    const kalk = (e: PointerEvent) => {
      if (!this.parmak.delete(e.pointerId) || this.parmak.size || e.pointerType !== "touch") return;
      // Durup bırakan parmak savurmaz.
      if (e.timeStamp - this.son < 60 && !matchMedia("(prefers-reduced-motion: reduce)").matches) this.savur(performance.now());
    };
    const olaylar: [string, (e: never) => void][] = [
      ["pointerdown", (e: PointerEvent) => {
        if (e.button) return;
        this.dur();
        this.parmak.set(e.pointerId, [e.clientX, e.clientY]);
        el.setPointerCapture(e.pointerId);
        this.son = e.timeStamp;
      }],
      ["pointermove", this.oynat],
      ["pointerup", kalk],
      ["pointercancel", kalk],
      ["wheel", (e: WheelEvent) => {
        if (!this.acik) return;
        e.preventDefault();
        // Tekerleğin tıkları birikir ve birkaç kareye yayılır; görüntü zıplamaz.
        const istek = -Math.log(0.95) * Math.sign(e.deltaY) * Math.min(3, Math.abs(e.deltaY * (e.deltaMode ? 16 : 1)) * 0.01);
        const yakin = clamp(this.yakin + istek, -1, 1);
        this.dur();
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) return this.uygula(0, 0, Math.exp(yakin));
        this.yakin = yakin;
        this.yakinlas(performance.now() - 16);
      }],
    ];
    olaylar.forEach(([ad, f]) => el.addEventListener(ad, f as EventListener, { passive: false }));
    this.birak = () => olaylar.forEach(([ad, f]) => el.removeEventListener(ad, f as EventListener));
  }

  private dur() {
    cancelAnimationFrame(this.kare);
    this.ivme = [0, 0];
    this.yakin = 0;
  }

  private yakinlas(once: number) {
    this.kare = requestAnimationFrame(() => {
      if (!this.acik) return this.dur();
      const simdi = performance.now();
      const pay = Math.abs(this.yakin) < 0.004 ? this.yakin : this.yakin * (1 - Math.exp(-Math.min(50, simdi - once) / 70));
      this.yakin -= pay;
      this.uygula(0, 0, Math.exp(pay));
      if (this.yakin) this.yakinlas(simdi);
    });
  }

  private savur(once: number) {
    this.kare = requestAnimationFrame(() => {
      const simdi = performance.now();
      const dt = Math.min(50, simdi - once);
      const [x, y] = this.ivme;
      if (!this.acik || Math.hypot(x, y) < 0.02) return;
      this.dondur(x * dt, y * dt);
      const k = Math.exp(-dt / 220);
      this.ivme = [x * k, y * k];
      this.savur(simdi);
    });
  }

  private dondur(x: number, y: number) {
    // Dürbünle bakarken aynı parmak hareketi daha az çevirir.
    const k = (2 * Math.PI * this.hiz * (this.fov ? this.kamera.fov / 58 : 1)) / this.el.clientHeight;
    this.uygula(x * k, y * k);
  }

  private oynat = (e: PointerEvent) => {
    const once = this.parmak.get(e.pointerId);
    if (!once) return;
    const oteki = [...this.parmak].find(([id]) => id !== e.pointerId)?.[1];
    const [x, y] = [e.clientX - once[0], e.clientY - once[1]];
    this.parmak.set(e.pointerId, [e.clientX, e.clientY]);
    const dt = Math.max(1, e.timeStamp - this.son);
    this.son = e.timeStamp;
    if (!this.acik) return;
    if (!oteki) {
      this.ivme = [MathUtils.lerp(this.ivme[0], x / dt, 0.4), MathUtils.lerp(this.ivme[1], y / dt, 0.4)];
      return this.dondur(x, y);
    }
    this.ivme = [0, 0];
    const boy = (p: Nokta) => Math.hypot(p[0] - oteki[0], p[1] - oteki[1]) || 1;
    this.uygula(0, 0, boy(once) / boy([e.clientX, e.clientY]), x / 2, y / 2);
  };

  /** Kamerayı sınırların içine alıp hedefe çevirir. */
  uygula(yatay = 0, dikey = 0, oran = 1, kayX = 0, kayY = 0) {
    const { s, v, kamera, hedef, fov } = this;
    s.setFromVector3(v.copy(kamera.position).sub(hedef));
    s.theta -= yatay;
    s.phi = clamp(s.phi - dikey, ...this.egim);
    if (fov) {
      kamera.fov = clamp(kamera.fov * oran, ...fov);
      kamera.updateProjectionMatrix();
    } else {
      // Parmakların altındaki zemin parmaklarla birlikte kayar.
      const m = (2 * s.radius * Math.tan((kamera.fov * Math.PI) / 360)) / this.el.clientHeight;
      const [sn, cs] = [Math.sin(s.theta) * m, Math.cos(s.theta) * m];
      hedef.x -= cs * kayX + sn * kayY;
      hedef.z -= cs * kayY - sn * kayX;
      const r = Math.hypot(hedef.x, hedef.z);
      if (r > KAYMA) [hedef.x, hedef.z] = [(hedef.x * KAYMA) / r, (hedef.z * KAYMA) / r];
      s.radius *= oran;
    }
    let enAz = this.uzaklik[0];
    if (this.disari) {
      const h = hedef.dot(v.setFromSpherical(s).normalize());
      enAz = Math.sqrt(Math.max(0, h * h - hedef.lengthSq() + this.disari ** 2)) - h;
    }
    s.radius = clamp(s.radius, enAz, this.uzaklik[1]);
    kamera.position.copy(hedef).add(v.setFromSpherical(s));
    kamera.lookAt(hedef);
    this.degisti();
  }

  dispose() {
    this.dur();
    this.birak();
  }
}
