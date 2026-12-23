"use client";
import { useThree } from "@react-three/fiber";
import { useEffect, useState } from "react";
import type { BufferGeometry } from "three";
import dosyalar from "@/data/cephe.json";
import { coz } from "@/lib/cephe-dosya";
import { useDepo } from "@/lib/depo";
import { agdanGeometri, dokuluGeometri } from "./geometri";
import { useBeton } from "./malzeme";
import { Yazi } from "./Yazi";

type Parca = { ag: BufferGeometry; yazi: BufferGeometry | null };

/** Önceden hesaplanmış ağı indirir (scripts/cephe-uret.ts). Gelmezse stadyum cephesiz görünür. */
function useParca(url: string | null): Parca | null {
  const invalidate = useThree((s) => s.invalidate);
  const [parca, setParca] = useState<Parca | null>(null);
  useEffect(() => {
    if (!url) return;
    const iptal = new AbortController();
    let p: Parca | null = null;
    fetch(url, { signal: iptal.signal })
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((veri) => {
        if (iptal.signal.aborted) return;
        const { ag, yazi } = coz(veri);
        p = { ag: agdanGeometri(ag), yazi: yazi.uv.length ? dokuluGeometri(yazi) : null };
        setParca(p);
        invalidate();
      })
      .catch(() => {});
    return () => {
      iptal.abort();
      p?.ag.dispose();
      p?.yazi?.dispose();
    };
  }, [url, invalidate]);
  return parca;
}

/** Dış cephe her zaman, sokak ayrıntıları yalnızca sokaktan bakarken çizilir ve ilk bakışta iner. */
export function Cephe() {
  const sokakta = useDepo((s) => s.mod === "cephe");
  const [istendi, setIstendi] = useState(false);
  if (sokakta && !istendi) setIstendi(true);
  const cephe = useParca(dosyalar.cephe);
  const sokak = useParca(istendi ? dosyalar.sokak : null);
  const malzeme = useBeton(1);
  return (
    <>
      {cephe && <mesh geometry={cephe.ag} material={malzeme} />}
      {cephe?.yazi && <Yazi geometri={cephe.yazi} gorsel="/pano/cephe.webp" />}
      {sokak && <mesh geometry={sokak.ag} material={malzeme} visible={sokakta} />}
    </>
  );
}
