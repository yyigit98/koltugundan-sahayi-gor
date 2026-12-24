"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { type BufferGeometry, DoubleSide, type Mesh, SRGBColorSpace, type Texture, TextureLoader } from "three";

/** Örtüden süzülen yazının koyuluğu. */
const GOLGE = 0.7;

/**
 * Saydam zeminli yazı görseli: harflerin dışı çizilmez. `tavan`: aynı yazının örtünün altındaki
 * gölgesi; tribünden bakınca görülür, kamera çatının üstündeyken çizilmez.
 */
export function Yazi({ geometri, gorsel, tavan }: { geometri: BufferGeometry; gorsel: string; tavan?: BufferGeometry }) {
  const alt = useRef<Mesh>(null);
  useFrame(({ camera }) => { if (alt.current) alt.current.visible = camera.position.y < 45; });
  const invalidate = useThree((s) => s.invalidate);
  const [doku, setDoku] = useState<Texture | null>(null);
  useEffect(() => {
    const t = new TextureLoader().load(gorsel, () => { setDoku(t); invalidate(); });
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 8;
    return () => t.dispose();
  }, [invalidate, gorsel]);
  return doku && (
    <>
      <mesh geometry={geometri}>
        <meshBasicMaterial map={doku} alphaTest={0.45} alphaToCoverage side={DoubleSide} />
      </mesh>
      {tavan && (
        <mesh ref={alt} geometry={tavan} raycast={() => null}>
          <meshBasicMaterial map={doku} transparent opacity={GOLGE} userData={{ guc: GOLGE }} depthWrite={false} side={DoubleSide} forceSinglePass />
        </mesh>
      )}
    </>
  );
}
