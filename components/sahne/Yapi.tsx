"use client";
import { lazy, useMemo } from "react";
import { BufferAttribute, DoubleSide } from "three";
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
import { ara } from "./Tiklama";
import { Yazi } from "./Yazi";

// GLB yükleyicisi yalnızca model varken indirilir.
const Model = process.env.MODEL_URL ? lazy(() => import("./Model")) : null;

function GriKutu() {
  const catiVar = useDepo((s) => (s.catiAcik && !s.bloklar) || s.mod === "koltuk" || s.mod === "anlati");
  const cam = useMemo(() => agdanGeometri(locaCamAgi(), ayiriciCamAgi(bloklar)), []);
  const ortu = useMemo(() => {
    const ag = catiAgi();
    const g = agdanGeometri(ag);
    g.setAttribute("normal", new BufferAttribute(ag.normal, 3));
    return g;
  }, []);
  // Membran ışığı biraz geçirir: alttan bakınca kararmaz. Doku burada hafif bir kir izidir.
  // Ana sayfada çatı silinerek kalkar. Saydamlık baştan verilir; sonradan açmak malzemeyi yeniden derletir.
  const silinir = useDepo((s) => s.mod === "anlati");
  const membran = useBeton(0.45, { color: "#dcdfe3", emissive: "#5f6468", emissiveIntensity: 0.55, transparent: silinir, forceSinglePass: true });
  const yazi = useMemo(() => dokuluGeometri(catiYaziYuzleri()), []);
  const tavanYazisi = useMemo(() => dokuluGeometri(catiYaziYuzleri(true)), []);
  const kiris = useMemo(() => agdanGeometri(catiKirisAgi(), donanimAgi(bloklar)), []);
  return (
    <>
      <mesh geometry={cam} renderOrder={1}>
        <meshBasicMaterial color="#d5e9f3" transparent opacity={0.2} side={DoubleSide} depthWrite={false} />
      </mesh>
      {catiVar && (
        <group name="cati">
          {/* Çatıya tıklamak altındaki görünmeyen koltuğu seçmesin. */}
          <mesh geometry={ortu} material={membran} raycast={ara} onClick={(e) => e.stopPropagation()} onPointerMove={(e) => e.stopPropagation()} />
          {/* MUSTAFA KEMAL ATATÜRK; membranın kabarıklığını izler, tribünden tavanda ters okunur. */}
          <Yazi geometri={yazi} gorsel="/cati/yazi.webp" tavan={tavanYazisi} />
          <mesh geometry={kiris}>
            <meshLambertMaterial vertexColors side={DoubleSide} transparent={silinir} forceSinglePass />
          </mesh>
        </group>
      )}
    </>
  );
}

/** Basamaklar, saha çevresi ve panoların kasası; hazır model olsa da veriden üretilir. */
export function Tribun() {
  const g = useMemo(() => agdanGeometri(tribunAgi(bloklar), tribunAyrintiAgi(bloklar), sahaAyrintiAgi(), kaleAgi(), ledKasaAgi(led.seritler), panoCerceveAgi(etkinPanolar(led.panolar))), []);
  return <mesh geometry={g} material={useBeton(1)} />;
}

/** Loca katı ve kuleler. */
export function UstYapi() {
  const g = useMemo(() => (MODEL_URL ? null : agdanGeometri(ustYapiAgi(), locaAgi(), feneriumAgi(bloklar))), []);
  const malzeme = useBeton(1);
  return g && <mesh geometry={g} material={malzeme} />;
}

export function Cati() {
  return Model && MODEL_URL ? <Model url={MODEL_URL} /> : <GriKutu />;
}
