"use client";
import { useThree } from "@react-three/fiber";
import { lazy, useEffect, useMemo, useState } from "react";
import { BufferAttribute, DoubleSide, SRGBColorSpace, Texture, TextureLoader } from "three";
import { useDepo } from "@/lib/depo";
import { locaAgi, locaCamAgi } from "@/lib/loca";
import { ayiriciCamAgi, donanimAgi, feneriumAgi } from "@/lib/donanim";
import { MODEL_URL } from "@/lib/model";
import { catiAgi, catiYaziYuzleri } from "@/lib/cati";
import { kaleAgi, sahaAyrintiAgi, tribunAyrintiAgi } from "@/lib/ayrinti";
import { bloklar, led } from "@/lib/veri";
import { catiKirisAgi, etkinPanolar, ledKasaAgi, panoCerceveAgi, tribunAgi, ustYapiAgi } from "@/lib/yapi";
import { agdanGeometri, dokuluGeometri } from "./geometri";
import { useBeton } from "./malzeme";

// GLB yükleyicisi yalnızca model varken indirilir.
const Model = process.env.MODEL_URL ? lazy(() => import("./Model")) : null;

/** Çatının üstündeki MUSTAFA KEMAL ATATÜRK yazısı; membranın kabarıklığını izler. */
function CatiYazisi() {
  const invalidate = useThree((s) => s.invalidate);
  const g = useMemo(() => dokuluGeometri(catiYaziYuzleri()), []);
  const [doku, setDoku] = useState<Texture | null>(null);
  useEffect(() => {
    const t = new TextureLoader().load("/cati/yazi.webp", () => { setDoku(t); invalidate(); });
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 8;
    return () => t.dispose();
  }, [invalidate]);
  useEffect(() => () => g.dispose(), [g]);
  return doku && (
    <mesh geometry={g}>
      <meshBasicMaterial map={doku} alphaTest={0.45} side={DoubleSide} />
    </mesh>
  );
}

function GriKutu() {
  const catiVar = useDepo((s) => s.catiAcik || s.mod === "koltuk");
  const cam = useMemo(() => agdanGeometri(locaCamAgi(), ayiriciCamAgi(bloklar)), []);
  const ortu = useMemo(() => {
    const ag = catiAgi();
    const g = agdanGeometri(ag);
    g.setAttribute("normal", new BufferAttribute(ag.normal, 3));
    return g;
  }, []);
  // Membran ışığı biraz geçirir: alttan bakınca kararmaz. Doku burada hafif bir kir izidir.
  const membran = useBeton(0.45, { color: "#dcdfe3", emissive: "#5f6468", emissiveIntensity: 0.55 });
  const kiris = useMemo(() => agdanGeometri(catiKirisAgi(), donanimAgi(bloklar)), []);
  return (
    <>
      <mesh geometry={cam} renderOrder={1}>
        <meshBasicMaterial color="#d5e9f3" transparent opacity={0.2} side={DoubleSide} depthWrite={false} />
      </mesh>
      {catiVar && (
        <>
          {/* Çatıya tıklamak altındaki görünmeyen koltuğu seçmesin. */}
          <mesh geometry={ortu} material={membran} onClick={(e) => e.stopPropagation()} onPointerMove={(e) => e.stopPropagation()} />
          <CatiYazisi />
          <mesh geometry={kiris}>
            <meshLambertMaterial vertexColors side={DoubleSide} />
          </mesh>
        </>
      )}
    </>
  );
}

/** Basamaklar, saha çevresi ve panoların kasası; hazır model olsa da veriden üretilir. */
export function Tribun() {
  const g = useMemo(() => agdanGeometri(tribunAgi(bloklar), tribunAyrintiAgi(bloklar), sahaAyrintiAgi(), kaleAgi(), ledKasaAgi(led.seritler), panoCerceveAgi(etkinPanolar(led.panolar))), []);
  return <mesh geometry={g} material={useBeton(1)} />;
}

/** Loca katı, kuleler ve cephe. */
export function UstYapi() {
  const g = useMemo(() => (MODEL_URL ? null : agdanGeometri(ustYapiAgi(), locaAgi(), feneriumAgi(bloklar))), []);
  const malzeme = useBeton(1);
  return g && <mesh geometry={g} material={malzeme} />;
}

export function Cati() {
  return Model && MODEL_URL ? <Model url={MODEL_URL} /> : <GriKutu />;
}
