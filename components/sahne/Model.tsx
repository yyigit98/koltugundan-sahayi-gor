"use client";
import { useGLTF } from "@react-three/drei";

/** Hazırlanmış GLB. Koltuk ve basamak içermez; onlar her zaman veriden üretilir. */
export default function Model({ url }: { url: string }) {
  const { scene } = useGLTF(url, false, true);
  return <primitive object={scene} />;
}
