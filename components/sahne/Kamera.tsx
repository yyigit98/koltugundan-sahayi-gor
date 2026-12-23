"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { useDepo } from "@/lib/depo";
import { genelKamera, GENEL_FOV, HEDEF } from "@/lib/kamera";
import { gozNoktasi, koltukKonumu, siraBul } from "@/lib/koltuk";
import { blokBul } from "@/lib/veri";

/** Geçiş süresi, milisaniye. Kare sayısına değil saate bağlıdır. */
const SURE = 1100;
/** Koltukta kamera, gözün hemen önündeki bu noktanın çevresinde döner: başını çevirmek gibi. */
const ON = 0.05;

type Gecis = { baslangic: number | null; aninda: boolean; konum: Vector3; bakis: Vector3; fov: number; konum0: Vector3; bakis0: Vector3; fov0: number };

export function Kamera() {
  const kamera = useThree((s) => s.camera) as PerspectiveCamera;
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const oran = useThree((s) => Math.round((s.size.width / s.size.height) * 20) / 20);
  const mod = useDepo((s) => s.mod);
  const durbun = useDepo((s) => s.durbun);
  // Genel görünümde blok değiştirmek kamerayı oynatmaz.
  const secim = useDepo((s) => (s.mod === "koltuk" ? s.secim : null));
  const denetim = useRef<OrbitControls>(null);
  const gecis = useRef<Gecis | null>(null);
  const ilk = useRef(true);
  const oncekiKoltuk = useRef(false);

  useEffect(() => {
    const d = new OrbitControls(kamera, gl.domElement);
    d.enablePan = false;
    const ciz = () => invalidate();
    d.addEventListener("change", ciz);
    denetim.current = d;
    return () => {
      d.removeEventListener("change", ciz);
      d.dispose();
    };
  }, [kamera, gl, invalidate]);

  useEffect(() => {
    const d = denetim.current!;
    const koltukta = mod === "koltuk" && secim !== null;
    let konum: Vector3, bakis: Vector3, fov = GENEL_FOV;
    if (koltukta) {
      const p = koltukKonumu(siraBul(blokBul(secim.blok)!, secim.sira)!, secim.koltuk);
      konum = new Vector3(...gozNoktasi(p));
      bakis = new Vector3(0, 0, 0);
      fov = durbun ? 24 : oran < 0.8 ? 74 : 58;
    } else {
      konum = new Vector3(...genelKamera(oran));
      bakis = new Vector3(...HEDEF);
    }
    // Dürbün yalnızca görüş açısını değiştirir, çevrilen bakış yönü korunur.
    const ayniYer = koltukta && oncekiKoltuk.current && kamera.position.distanceTo(konum) < 0.2;
    const yon = kamera.getWorldDirection(new Vector3());
    if (ayniYer) bakis = konum.clone().addScaledVector(yon, 60);

    d.enabled = false;
    gecis.current = {
      baslangic: null,
      aninda: ilk.current || matchMedia("(prefers-reduced-motion: reduce)").matches,
      konum, bakis, fov,
      konum0: kamera.position.clone(),
      bakis0: kamera.position.clone().addScaledVector(yon, 80),
      fov0: kamera.fov,
    };
    ilk.current = false;
    oncekiKoltuk.current = koltukta;
    invalidate();
  }, [mod, secim, durbun, oran, kamera, invalidate]);

  useFrame(() => {
    const g = gecis.current;
    const d = denetim.current;
    if (!g || !d) return;
    g.baslangic ??= performance.now();
    const t = g.aninda ? 1 : Math.min(1, (performance.now() - g.baslangic) / SURE);
    const e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
    kamera.position.lerpVectors(g.konum0, g.konum, e);
    const bakis = g.bakis0.clone().lerp(g.bakis, e);
    kamera.fov = MathUtils.lerp(g.fov0, g.fov, e);
    kamera.near = kamera.position.length() > 140 ? 5 : 0.2;
    kamera.updateProjectionMatrix();
    kamera.lookAt(bakis);
    if (t < 1) return invalidate();

    gecis.current = null;
    const koltukta = oncekiKoltuk.current;
    d.minDistance = koltukta ? 0 : 60;
    d.maxDistance = koltukta ? 1 : Math.max(420, g.konum.length() * 1.3);
    d.minPolarAngle = koltukta ? 0.3 : 0.05;
    d.maxPolarAngle = koltukta ? Math.PI - 0.5 : Math.PI / 2 - 0.05;
    d.enableZoom = !koltukta;
    d.rotateSpeed = koltukta ? -0.35 : 0.6;
    if (koltukta) d.target.copy(g.konum).add(bakis.sub(g.konum).normalize().multiplyScalar(ON));
    else d.target.copy(g.bakis);
    d.enabled = true;
    d.update();
  });

  return null;
}
