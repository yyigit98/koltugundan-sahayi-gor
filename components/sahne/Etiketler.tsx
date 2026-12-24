"use client";
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { BufferAttribute, BufferGeometry, CanvasTexture, SRGBColorSpace } from "three";
import { ATLAS, type Etiket, etiketYuzleri, koltukEtiketleri, tribunEtiketleri } from "@/lib/ayrinti";
import { useDepo } from "@/lib/depo";
import { blokBul, bloklar } from "@/lib/veri";

function atlasDokusu(anizotropi: number) {
  const [G, Y] = [128, 64];
  const t = document.createElement("canvas");
  [t.width, t.height] = [G * 10, Y * 10];
  const c = t.getContext("2d")!;
  c.fillStyle = "#ffd21f";
  c.fillRect(0, 0, t.width, t.height);
  c.fillStyle = "#0d2257";
  c.font = "800 54px system-ui, sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  ATLAS.forEach((m, i) => c.fillText(m, (i % 10) * G + G / 2, Math.floor(i / 10) * Y + Y / 2 + 3));
  const d = new CanvasTexture(t);
  d.colorSpace = SRGBColorSpace;
  d.anisotropy = anizotropi;
  return d;
}

function geometri(etiketler: Etiket[]) {
  const y = etiketYuzleri(etiketler);
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(y.konum, 3));
  g.setAttribute("uv", new BufferAttribute(y.uv, 2));
  g.setIndex(new BufferAttribute(y.sira, 1));
  return g;
}

/** Merdivenlerde sıra numarası, girişlerde blok harfi, oturulan blokta koltuk numarası. */
export function Etiketler() {
  const gl = useThree((s) => s.gl);
  const doku = useMemo(() => atlasDokusu(Math.min(8, gl.capabilities.getMaxAnisotropy())), [gl]);
  const sabit = useMemo(() => geometri(tribunEtiketleri(bloklar)), []);
  const genel = useDepo((s) => s.mod === "genel" || s.mod === "anlati");
  const blokId = useDepo((s) => (s.mod === "koltuk" ? s.secim?.blok : undefined));
  const numaralar = useMemo(() => {
    const blok = blokId ? blokBul(blokId) : undefined;
    return blok ? geometri(koltukEtiketleri(blok)) : null;
  }, [blokId]);
  useEffect(() => () => { doku.dispose(); sabit.dispose(); }, [doku, sabit]);
  useEffect(() => () => numaralar?.dispose(), [numaralar]);

  return (
    <>
      {/* Genel görünümde ve ana sayfa turunda okunmayacak kadar küçüktür. */}
      <mesh geometry={sabit} visible={!genel}>
        <meshBasicMaterial map={doku} color="#e4e4e4" />
      </mesh>
      {numaralar && (
        <mesh geometry={numaralar}>
          <meshBasicMaterial map={doku} color="#e4e4e4" />
        </mesh>
      )}
    </>
  );
}
