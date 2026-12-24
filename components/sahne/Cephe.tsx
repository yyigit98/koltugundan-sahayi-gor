"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import type { BufferGeometry, Group } from "three";
import dosyalar from "@/data/cephe.json";
import { coz } from "@/lib/cephe-dosya";
import { useDepo } from "@/lib/depo";
import { disarida } from "@/lib/kamera";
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

/** Fenerin lambası; gece yanar. */
const FENER_ISIGI: [number, number, number] = [178, 13.95, 25];

/** Dış cephe her zaman, fener ile heykeller stadyumun dışından bakarken, sokak ayrıntıları yalnızca sokaktan bakarken çizilir ve ilk bakışta iner. */
export function Cephe() {
  const sokakta = useDepo((s) => s.mod === "cephe");
  const [istendi, setIstendi] = useState(false);
  if (sokakta && !istendi) setIstendi(true);
  const cephe = useParca(dosyalar.cephe);
  const sokak = useParca(istendi ? dosyalar.sokak : null);
  const peyzaj = useParca(dosyalar.peyzaj);
  const gece = useDepo((s) => s.gece);
  const dis = useRef<Group>(null);
  useFrame(({ camera }) => { if (dis.current) dis.current.visible = disarida(camera.position); });
  const malzeme = useBeton(1);
  return (
    <>
      {cephe && <mesh geometry={cephe.ag} material={malzeme} />}
      {cephe?.yazi && <Yazi geometri={cephe.yazi} gorsel="/pano/cephe.webp" />}
      {peyzaj && (
        <group ref={dis}>
          <mesh geometry={peyzaj.ag} material={malzeme} />
          {gece && (
            <mesh position={FENER_ISIGI} raycast={() => null}>
              <sphereGeometry args={[0.8, 8, 6]} />
              <meshBasicMaterial color="#fff0b0" fog={false} />
            </mesh>
          )}
        </group>
      )}
      {sokak && <mesh geometry={sokak.ag} material={malzeme} visible={sokakta} />}
    </>
  );
}
