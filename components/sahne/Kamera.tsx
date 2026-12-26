"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import { useDepo } from "@/lib/depo";
import { disNokta } from "@/lib/noktalar";
import { blokGorunumu, blokKamera, disarida, disYol, genelKamera, GENEL_FOV, HEDEF } from "@/lib/kamera";
import { gozNoktasi, koltukKonumu, siraBul } from "@/lib/koltuk";
import { blokBul } from "@/lib/veri";
import { Yorunge } from "./yorunge";

/** Geçiş süresi, milisaniye. Kare sayısına değil saate bağlıdır. */
const SURE = 1000;
/** Yan koltuğa veya arka sıraya geçmek: hemen başlar ki art arda basınca takılmasın. */
const ADIM_SURE = 380;
const ADIM = 6;
const SOKAK_SURE = 1700;
/** Koltukta kamera, gözün hemen önündeki bu noktanın çevresinde döner: başını çevirmek gibi. */
const ON = 0.05;

type Gecis = { baslangic: number | null; sure: number; adim: boolean; cevreden: boolean; aninda: boolean; konum: Vector3; bakis: Vector3; fov: number; konum0: Vector3; bakis0: Vector3; fov0: number };

export function Kamera() {
  const kamera = useThree((s) => s.camera) as PerspectiveCamera;
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const oran = useThree((s) => Math.round((s.size.width / s.size.height) * 20) / 20);
  const mod = useDepo((s) => s.mod);
  const durbun = useDepo((s) => s.durbun);
  // Genel görünümde blok değiştirmek kamerayı oynatmaz.
  const secim = useDepo((s) => (s.mod === "koltuk" ? s.secim : null));
  const nokta = useDepo((s) => (s.mod === "cephe" ? s.nokta : null));
  const ucus = useDepo((s) => s.ucus);
  const denetim = useRef<Yorunge>(null);
  const gecis = useRef<Gecis | null>(null);
  const ilk = useRef(true);
  const oncekiKoltuk = useRef(false);
  /** Kamera bir noktada durup çevresine bakıyor: koltukta veya sokakta. */
  const yerinde = useRef(false);

  useEffect(() => {
    const d = new Yorunge(kamera, gl.domElement, invalidate);
    denetim.current = d;
    return () => d.dispose();
  }, [kamera, gl, invalidate]);

  useEffect(() => {
    const d = denetim.current!;
    const koltukta = mod === "koltuk" && secim !== null;
    const sokak = disNokta(nokta);
    let konum: Vector3, bakis: Vector3, fov = GENEL_FOV;
    if (koltukta) {
      const p = koltukKonumu(siraBul(blokBul(secim.blok)!, secim.sira)!, secim.koltuk);
      konum = new Vector3(...gozNoktasi(p));
      bakis = new Vector3(0, 0, 0);
      fov = durbun ? 24 : oran < 0.8 ? 74 : 58;
    } else if (sokak) {
      konum = new Vector3(...sokak.goz);
      bakis = new Vector3(...sokak.bak);
      fov = oran < 0.8 ? 76 : 66;
    } else {
      konum = new Vector3(...(useDepo.getState().bloklar ? blokKamera : genelKamera)(oran));
      bakis = new Vector3(...HEDEF);
    }
    // Dürbün yalnızca görüş açısını değiştirir, çevrilen bakış yönü korunur.
    const ayniYer = koltukta && oncekiKoltuk.current && kamera.position.distanceTo(konum) < 0.2;
    const yon = kamera.getWorldDirection(new Vector3());
    if (ayniYer) bakis = konum.clone().addScaledVector(yon, 60);

    const adim = koltukta && oncekiKoltuk.current && kamera.position.distanceTo(konum) < ADIM;
    d.acik = false;
    gecis.current = {
      baslangic: null,
      sure: sokak ? SOKAK_SURE : adim ? ADIM_SURE : SURE,
      adim,
      cevreden: disarida(kamera.position) && (sokak !== undefined || kamera.position.y < 20),
      aninda: ilk.current || matchMedia("(prefers-reduced-motion: reduce)").matches,
      konum, bakis, fov,
      konum0: kamera.position.clone(),
      bakis0: kamera.position.clone().addScaledVector(yon, 80),
      fov0: kamera.fov,
    };
    ilk.current = false;
    oncekiKoltuk.current = koltukta;
    yerinde.current = koltukta || sokak !== undefined;
    invalidate();
  }, [mod, secim, nokta, durbun, oran, ucus, kamera, invalidate]);

  useFrame(() => {
    const g = gecis.current;
    const d = denetim.current;
    if (!d) return;
    if (!g) {
      const { mod, bloklar, ayarla } = useDepo.getState();
      if (mod !== "genel") return;
      const yakin = blokGorunumu(kamera.position.distanceTo(d.hedef), oran, bloklar);
      if (yakin !== bloklar) ayarla({ bloklar: yakin });
      return;
    }
    g.baslangic ??= performance.now();
    const t = g.aninda ? 1 : Math.min(1, (performance.now() - g.baslangic) / g.sure);
    const e = g.adim ? 1 - (1 - t) ** 3 : t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
    if (g.cevreden) kamera.position.set(...disYol(g.konum0.toArray(), g.konum.toArray(), e));
    else kamera.position.lerpVectors(g.konum0, g.konum, e);
    const bakis = g.bakis0.clone().lerp(g.bakis, e);
    kamera.fov = MathUtils.lerp(g.fov0, g.fov, e);
    kamera.near = kamera.position.length() > 140 && kamera.position.y > 10 ? 5 : 0.2;
    kamera.updateProjectionMatrix();
    kamera.lookAt(bakis);
    if (t < 1) return invalidate();

    gecis.current = null;
    const koltukta = yerinde.current;
    d.uzaklik = koltukta ? [0, 1] : [0, Math.max(420, g.konum.length() * 1.3)];
    d.disari = koltukta ? 0 : 130;
    d.egim = koltukta ? [0.3, Math.PI - 0.5] : [0.05, Math.PI / 2 - 0.1];
    // Koltukta ve sokakta yakınlaşmak yürümek değil, dürbünle bakmaktır: yalnızca görüş açısı daralır.
    d.fov = koltukta ? [20, Math.max(58, g.fov)] : null;
    d.hiz = koltukta ? -0.35 : 0.6;
    if (koltukta) d.hedef.copy(g.konum).add(bakis.sub(g.konum).normalize().multiplyScalar(ON));
    else d.hedef.copy(g.bakis);
    d.acik = true;
    d.uygula();
  });

  return null;
}
