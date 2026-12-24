"use client";
import { createRoot, events, extend, invalidate, type ReconcilerRoot, type RenderProps } from "@react-three/fiber";
import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  CircleGeometry, Color, ConeGeometry, DirectionalLight, Fog, Group, HemisphereLight, Mesh,
  MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, PointLight, SphereGeometry,
} from "three";

// Fiber'ın hazır <Canvas> bileşeni Three.js'in tamamını pakete alır. Burada yalnızca
// JSX'te kullanılan sınıflar kayıtlı; yeni bir etiket kullanınca bu listeye ekle.
extend({
  CircleGeometry, Color, ConeGeometry, DirectionalLight, Fog, Group, HemisphereLight, Mesh,
  MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, PointLight, SphereGeometry,
});

type Ayar = Omit<RenderProps<HTMLCanvasElement>, "size" | "events">;

export function Tuval({ ayar, children }: { ayar: Ayar; children: ReactNode }) {
  const kap = useRef<HTMLDivElement>(null);
  const [hata, setHata] = useState<unknown>(null);
  const son = useRef({ ayar, children });
  useEffect(() => { son.current = { ayar, children }; });

  useEffect(() => {
    const kutu = kap.current!;
    // Tuval her kuruluşta yenidir: kapatılan bir WebGL bağlamı yeniden kullanılamaz.
    const tuval = document.createElement("canvas");
    tuval.style.cssText = "display:block;width:100%;height:100%;touch-action:none";
    kutu.append(tuval);
    let kok: ReconcilerRoot<HTMLCanvasElement> | null = createRoot(tuval);
    let bagli = false;

    const ciz = async () => {
      const { width, height, top, left } = kutu.getBoundingClientRect();
      if (!width || !height || !kok) return;
      try {
        await kok.configure({
          ...son.current.ayar, events, size: { width, height, top, left },
          onCreated: (d) => {
            if (!bagli) d.events.connect?.(tuval);
            bagli = true;
          },
        });
        kok?.render(son.current.children);
      } catch (e) {
        setHata(e);
      }
    };
    // Telefon arka plandaki sekmenin ekran kartı belleğini alabilir. Geri gelince yeniden çizilir.
    tuval.addEventListener("webglcontextrestored", () => invalidate());
    const izle = new ResizeObserver(ciz);
    izle.observe(kutu);
    return () => {
      izle.disconnect();
      kok?.unmount();
      kok = null;
      tuval.remove();
    };
  }, []);

  if (hata) throw hata;
  return <div ref={kap} className="absolute inset-0" aria-hidden />;
}
