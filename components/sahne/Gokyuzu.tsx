"use client";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { useDepo } from "@/lib/depo";
import { BackSide, type Mesh, MeshBasicMaterial, SRGBColorSpace, TextureLoader } from "three";

const ALT = 6;

/**
 * Koltuk görünümünün gökyüzü. Kamera stadyumdan uzaklaştıkça silinir: genel görünüm düz
 * arka planını korur, kamera kubbenin dışında kalıp boş ekran göstermez.
 */
export function Gokyuzu() {
  const doku = useLoader(TextureLoader, "/doku/gokyuzu.webp");
  const invalidate = useThree((s) => s.invalidate);
  const gece = useDepo((s) => s.gece);
  const ag = useRef<Mesh>(null);
  const malzeme = useMemo(() => {
    doku.colorSpace = SRGBColorSpace;
    return new MeshBasicMaterial({ map: doku, side: BackSide, fog: false, transparent: true, depthWrite: false });
  }, [doku]);
  useEffect(() => {
    invalidate();
    return () => malzeme.dispose();
  }, [malzeme, invalidate]);
  useEffect(() => {
    malzeme.color.set(gece ? "#26315f" : "#ffffff");
    invalidate();
  }, [malzeme, gece, invalidate]);
  useFrame(({ camera }) => {
    const guc = Math.min(1, Math.max(0, (230 - camera.position.length()) / 90));
    malzeme.opacity = guc;
    if (ag.current) ag.current.visible = guc > 0;
  });
  return (
    <mesh ref={ag} material={malzeme} renderOrder={-1} raycast={() => null}>
      <sphereGeometry args={[850, 48, 20, 0, Math.PI * 2, 0, ((90 + ALT) * Math.PI) / 180]} />
    </mesh>
  );
}
