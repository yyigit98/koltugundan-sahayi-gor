"use client";
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import { BufferGeometry, Float32BufferAttribute, SRGBColorSpace, Texture, TextureLoader } from "three";
import { useDepo } from "@/lib/depo";
import { led } from "@/lib/veri";
import { etkinPanolar, panoYuzleri } from "@/lib/yapi";

const panolar = etkinPanolar(led.panolar);
const gorseller = [...new Set(panolar.map((p) => p.gorsel))];

/** Çatı altındaki baskılı panolar; kasaları Yapi.tsx'teki ortak ağdadır. Aynı görseli kullananlar tek çizimde birleşir. */
export function Panolar() {
  const hazir = useDepo((s) => s.hazir);
  const { gl, invalidate } = useThree();
  const [dokular, setDokular] = useState<Record<string, Texture>>({});
  const yuzler = useMemo(() => gorseller.map((gorsel) => {
    const y = panoYuzleri(panolar.filter((p) => p.gorsel === gorsel));
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(y.konum, 3));
    g.setAttribute("uv", new Float32BufferAttribute(y.uv, 2));
    g.setIndex(y.sira);
    return { gorsel, g };
  }), []);

  useEffect(() => {
    if (!hazir) return;
    let iptal = false;
    const yukleyici = new TextureLoader();
    Promise.allSettled(gorseller.map((g) => yukleyici.loadAsync(g))).then((sonuc) => {
      const d: Record<string, Texture> = {};
      sonuc.forEach((r, i) => {
        if (r.status !== "fulfilled") return;
        if (iptal) return r.value.dispose();
        r.value.colorSpace = SRGBColorSpace;
        r.value.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
        d[gorseller[i]] = r.value;
      });
      if (!iptal) setDokular(d);
    });
    return () => { iptal = true; };
  }, [hazir, gl]);
  useEffect(() => {
    invalidate();
    return () => Object.values(dokular).forEach((t) => t.dispose());
  }, [dokular, invalidate]);

  return (
    <>
      {yuzler.map(({ gorsel, g }) => dokular[gorsel] && (
        <mesh key={gorsel} geometry={g}>
          <meshBasicMaterial map={dokular[gorsel]} color="#ececec" />
        </mesh>
      ))}
    </>
  );
}
