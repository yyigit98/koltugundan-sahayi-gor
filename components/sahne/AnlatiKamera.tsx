"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import type { Fog, Material, Mesh, PerspectiveCamera } from "three";
import { catiGucu, kareBul, kareler, SON_KOLTUK } from "@/lib/anlati";
import { gozNoktasi, koltukKonumu, siraBul } from "@/lib/koltuk";
import { blokBul } from "@/lib/veri";
import { adlariYerlestir } from "./AdYerleri";

/** Sayfa kaydırıldıkça kamerayı duraklar arasında yürütür. Sayfa durunca çizim de durur. */
export default function AnlatiKamera() {
  const { gl, scene, invalidate } = useThree();
  const kamera = useThree((s) => s.camera) as PerspectiveCamera;
  const { width, height } = useThree((s) => s.size);
  const hedef = useRef(0);
  const simdi = useRef(-1);
  const k = useMemo(() => {
    const sira = siraBul(blokBul(SON_KOLTUK.blok)!, SON_KOLTUK.sira)!;
    return kareler(width / height, gozNoktasi(koltukKonumu(sira, SON_KOLTUK.koltuk)));
  }, [width, height]);

  useEffect(() => {
    const adimlar = document.querySelectorAll<HTMLElement>("[data-durak]");
    const sakin = matchMedia("(prefers-reduced-motion: reduce)");
    const oku = () => {
      const boy = adimlar[1].offsetTop - adimlar[0].offsetTop;
      // Başka sayfaya geçerken bölümler sökülmüş olur; ölçüleri sıfırdır.
      if (!boy) return;
      const t = Math.min(adimlar.length - 1, Math.max(0, (scrollY - adimlar[0].offsetTop) / boy));
      hedef.current = sakin.matches ? Math.round(t) : t;
      if (simdi.current < 0 || sakin.matches) simdi.current = hedef.current;
      invalidate();
    };
    oku();
    addEventListener("scroll", oku, { passive: true });
    addEventListener("resize", oku);
    return () => {
      removeEventListener("scroll", oku);
      removeEventListener("resize", oku);
    };
  }, [k, invalidate]);

  useFrame((_, dt) => {
    // Tekerleğin basamakları görünmesin: kamera hedefe yumuşayarak yetişir.
    const fark = hedef.current - simdi.current;
    simdi.current = Math.abs(fark) < 0.0004 ? hedef.current : simdi.current + fark * (1 - Math.exp(-Math.min(dt, 0.05) * 7));
    const t = Math.max(0, simdi.current);
    const { konum, bakis, fov, kay } = kareBul(k, t);
    kamera.position.set(...konum);
    kamera.fov = fov;
    kamera.near = kamera.position.length() > 140 ? 5 : 0.2;
    kamera.setViewOffset(width, height, -kay[0] * width, kay[1] * height, width, height);
    kamera.lookAt(...bakis);
    kamera.updateMatrixWorld();
    // Dar ekranda kamera çok uzaklaşır; sis stadyumu yutmasın diye uzaklıkla birlikte çekilir.
    const sis = scene.fog as Fog | null;
    if (sis) {
      const uzak = kamera.position.length();
      sis.near = Math.max(450, uzak * 1.2);
      sis.far = Math.max(1100, uzak * 2.2);
    }

    const guc = catiGucu(t);
    const cati = scene.getObjectByName("cati");
    if (cati) {
      cati.visible = guc > 0.01;
      cati.position.y = (1 - guc) * 34;
      cati.traverse((n) => {
        const m = (n as Mesh).material as Material | undefined;
        if (!m) return;
        // Saydam ve çift yüzlü malzeme yoksa iki kez çizilir.
        if (!m.transparent) Object.assign(m, { transparent: true, forceSinglePass: true, needsUpdate: true });
        m.opacity = guc * (m.userData.guc ?? 1);
      });
    }
    if (Math.abs(t - 2) < 0.3) adlariYerlestir(kamera, gl.domElement.clientWidth, gl.domElement.clientHeight);
    else document.querySelectorAll<HTMLElement>("[id^='ad-']").forEach((e) => { e.style.opacity = "0"; });
    if (simdi.current !== hedef.current) invalidate();
  });
  return null;
}
