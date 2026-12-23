"use client";
import { useThree } from "@react-three/fiber";
import { useEffect, useState } from "react";
import { type BufferGeometry, DoubleSide, SRGBColorSpace, type Texture, TextureLoader } from "three";

/** Saydam zeminli yazı görseli: harflerin dışı çizilmez. */
export function Yazi({ geometri, gorsel }: { geometri: BufferGeometry; gorsel: string }) {
  const invalidate = useThree((s) => s.invalidate);
  const [doku, setDoku] = useState<Texture | null>(null);
  useEffect(() => {
    const t = new TextureLoader().load(gorsel, () => { setDoku(t); invalidate(); });
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 8;
    return () => t.dispose();
  }, [invalidate, gorsel]);
  return doku && (
    <mesh geometry={geometri}>
      <meshBasicMaterial map={doku} alphaTest={0.45} alphaToCoverage side={DoubleSide} />
    </mesh>
  );
}
