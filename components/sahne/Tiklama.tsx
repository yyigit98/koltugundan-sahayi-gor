"use client";
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh } from "three";
import { useDepo } from "@/lib/depo";
import { koltukRengi } from "@/lib/desen";
import { enYakinKoltuk, gozNoktasi, koltukKonumu, sahaYonu, siraBul } from "@/lib/koltuk";
import { git } from "@/lib/gezinme";
import type { Secim } from "@/lib/tipler";
import { blokBul, bloklar, desenBul } from "@/lib/veri";
import { blokYuzeyleri, carpismaAgi } from "@/lib/yapi";
import { agdanGeometri, koltukYakin } from "./geometri";

/** Sürüklerken altta koltuk aranmaz; sürükleme zaten seçim sayılmaz. */
let surukluyor = false;
export const ara = function (this: Mesh, ...a: Parameters<Mesh["raycast"]>) { if (!surukluyor) Mesh.prototype.raycast.apply(this, a); };

type Ustunde = ReturnType<typeof useDepo.getState>["ustunde"];
const ayni = (a: Secim | null | undefined, b: Secim | null | undefined) => a?.blok === b?.blok && a?.sira === b?.sira && a?.koltuk === b?.koltuk;

function ustundeAyarla(ustunde: Ustunde) {
  const d = useDepo.getState();
  if (ustunde || d.ustunde) d.ayarla({ ustunde });
}

/** Blok başına birkaç üçgenlik görünmez ağ; 50 bin koltuk tek tek taranmaz. */
export function Tiklama() {
  const { g, sahip } = useMemo(() => {
    const ag = carpismaAgi(bloklar);
    return { g: agdanGeometri(ag), sahip: ag.bloklar };
  }, []);
  const tuval = useThree((s) => s.gl.domElement);
  const yol = useRef(0);
  // Başladığı yere dönen sürükleme de sayılsın diye en uzak nokta tutulur.
  useEffect(() => {
    let x = 0, y = 0;
    const bas = (e: PointerEvent) => { [x, y] = [e.clientX, e.clientY]; yol.current = e.isPrimary ? 0 : 99; surukluyor = false; };
    const oynat = (e: PointerEvent) => { yol.current = Math.max(yol.current, Math.hypot(e.clientX - x, e.clientY - y)); surukluyor = e.buttons > 0 && yol.current > 8; };
    tuval.addEventListener("pointerdown", bas);
    const cik = () => ustundeAyarla(null);
    tuval.addEventListener("pointermove", oynat);
    tuval.addEventListener("pointerleave", cik);
    return () => {
      tuval.removeEventListener("pointerdown", bas);
      tuval.removeEventListener("pointermove", oynat);
      tuval.removeEventListener("pointerleave", cik);
    };
  }, [tuval]);
  return (
    <mesh
      geometry={g} visible={false} raycast={ara}
      onPointerMove={(e) => {
        // Yalnızca fare: dokunmada imleç yoktur, sürüklerken de bilgi gösterilmez.
        if (useDepo.getState().mod === "cephe" || e.pointerType !== "mouse" || e.buttons || e.faceIndex == null) return ustundeAyarla(null);
        e.stopPropagation();
        const blok = bloklar[sahip[Math.floor(e.faceIndex / 2)]];
        const secim = enYakinKoltuk(blok, [e.point.x, e.point.y, e.point.z]);
        const { secim: oturulan, mod } = useDepo.getState();
        if (mod === "koltuk" && ayni(secim, oturulan)) return ustundeAyarla(null);
        ustundeAyarla({ secim, x: e.nativeEvent.offsetX, y: e.nativeEvent.offsetY, en: tuval.clientWidth, boy: tuval.clientHeight });
      }}
      onPointerOut={() => ustundeAyarla(null)}
      onClick={(e) => {
        // Sürükleyip bırakmak seçim sayılmaz.
        if (useDepo.getState().mod === "cephe" || yol.current > 8 || e.faceIndex == null) return;
        e.stopPropagation();
        const blok = bloklar[sahip[Math.floor(e.faceIndex / 2)]];
        git(enYakinKoltuk(blok, [e.point.x, e.point.y, e.point.z]), "koltuk");
      }}
    />
  );
}

/** Genel görünümde seçili bloğu ve koltuğu gösterir. */
export function Isaret() {
  const secim = useDepo((s) => s.secim);
  const genel = useDepo((s) => s.mod === "genel");
  const blok = secim ? blokBul(secim.blok) : undefined;
  const yuzey = useMemo(() => {
    if (!blok) return null;
    const konum = blokYuzeyleri(blok, 1).flatMap(([a, b, c, d]) => [...a, ...b, ...c, ...a, ...c, ...d]);
    const y = new BufferGeometry();
    y.setAttribute("position", new Float32BufferAttribute(konum, 3));
    return y;
  }, [blok]);
  if (!genel || !secim || !blok || !yuzey) return null;
  const p = gozNoktasi(koltukKonumu(siraBul(blok, secim.sira)!, secim.koltuk));
  return (
    <>
      <mesh key={blok.id} geometry={yuzey} renderOrder={1} raycast={() => null}>
        <meshBasicMaterial color="#ffffff" transparent opacity={0.38} side={DoubleSide} depthWrite={false} depthTest={false} />
      </mesh>
      <mesh position={[p[0], p[1] + 3.2, p[2]]} rotation-x={Math.PI} raycast={() => null} renderOrder={3}>
        <coneGeometry args={[1.6, 5, 4]} />
        <meshBasicMaterial color="#ffd21f" depthTest={false} transparent />
      </mesh>
    </>
  );
}

/** Fareyle üzerine gelinen koltuk: yakında koltuğun kendisi, uzakta büyütülmüş işaret boyanır. */
export function Vurgu() {
  const id = useDepo((s) => (s.ustunde ? `${s.ustunde.secim.blok}|${s.ustunde.secim.sira}|${s.ustunde.secim.koltuk}` : ""));
  const kamera = useThree((s) => s.camera);
  const tuval = useThree((s) => s.gl.domElement);
  const geometri = useMemo(() => koltukYakin(), []);
  useEffect(() => () => geometri.dispose(), [geometri]);
  useEffect(() => {
    tuval.style.cursor = id ? "pointer" : "";
  }, [id, tuval]);
  if (!id) return null;
  const [blokId, no, koltuk] = id.split("|");
  const blok = blokBul(blokId)!;
  const sira = siraBul(blok, Number(no))!;
  const [x, y, z] = koltukKonumu(sira, Number(koltuk));
  const [nx, nz] = sahaYonu(sira);
  const sari = koltukRengi(blok, desenBul(blok), sira, Number(koltuk)) === "sari";
  const mesafe = Math.hypot(kamera.position.x - x, kamera.position.y - y, kamera.position.z - z);
  // Uzakta koltuk birkaç piksele düşer; görünür kalsın diye uzaklıkla büyür.
  const olcek = Math.max(1.12, mesafe * 0.022);
  return (
    <group position={[x, y - 0.02, z]} rotation-y={Math.atan2(nx, nz)} scale={olcek}>
      {/* Uzakta lacivert kenar, yakında açık ton: sarı vurgu sarı koltukların üstünde de seçilir. */}
      {(mesafe > 25 ? [["#081536", 1.3, 4], ["#ffd21f", 1, 5]] : [[sari ? "#fff4bd" : "#ffd21f", 1, 5]]).map(([renk, buyuk, sira]) => (
        <mesh key={renk} geometry={geometri} position-y={0.6 * (1 - Number(buyuk))} scale={Number(buyuk)} raycast={() => null} renderOrder={Number(sira)}>
          <meshLambertMaterial
            key={String(mesafe > 25)} color={renk} emissive={renk} emissiveIntensity={0.35} side={DoubleSide}
            depthTest={mesafe <= 25} depthWrite={Number(sira) === 5} transparent polygonOffset polygonOffsetFactor={-Number(sira)} polygonOffsetUnits={-40}
          />
        </mesh>
      ))}
    </group>
  );
}
