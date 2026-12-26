"use client";
import { addAfterEffect, useThree } from "@react-three/fiber";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Vector3 } from "three";
import { useDepo } from "@/lib/depo";
import { GENEL_FOV } from "@/lib/kamera";
import { adlariYerlestir, blokAdlariYerlestir } from "./AdYerleri";
import { Cephe } from "./Cephe";
import { Cevre } from "./Cevre";
import { Cozunurluk } from "./Cozunurluk";
import { Etiketler } from "./Etiketler";
import { Kamera } from "./Kamera";
import { Koltuklar } from "./Koltuklar";
import { Led } from "./Led";
import { Panolar } from "./Panolar";
import { GUNES, Saha } from "./Saha";
import { Gokyuzu } from "./Gokyuzu";
import { Isaret, Tiklama, Vurgu } from "./Tiklama";
import { Tuval } from "./Tuval";
import { Cati, Tribun, UstYapi } from "./Yapi";

const bakis = new Vector3();
// Yalnızca ana sayfada iner.
const AnlatiKamera = lazy(() => import("./AnlatiKamera"));

/** İlk kareyi bildirir, ölçümleri tuvale yazar, paylaşım için kare verir. */
function Gozlem({ kuruldu }: { kuruldu: boolean }) {
  const tamam = useRef(kuruldu);
  const { gl, scene, camera, invalidate } = useThree();
  const ayarla = useDepo((s) => s.ayarla);
  useEffect(() => {
    tamam.current = kuruldu;
    invalidate();
  }, [kuruldu, invalidate]);
  useEffect(() => {
    // Hata denetimi, gölgelendirici her derlendiğinde ekran kartını bekletir.
    gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
    let onceki = -1;
    const birak = addAfterEffect(() => {
      const { render, memory } = gl.info;
      if (render.frame === onceki || !render.calls) return;
      onceki = render.frame;
      // Plakadaki koniyi bakışa çevirir; planda sağ -x, yukarı +z'dir. React'i yeniden çalıştırmaz.
      const yon = camera.getWorldDirection(bakis);
      document.getElementById("bakis")?.setAttribute("transform", `rotate(${Math.round((Math.atan2(-yon.x, yon.z) * 180) / Math.PI)})`);
      Object.assign(gl.domElement.dataset, {
        kare: render.frame, cizim: render.calls, ucgen: render.triangles,
        geometri: memory.geometries, doku: memory.textures,
      });
      const { mod, bloklar } = useDepo.getState();
      const [en, boy] = [gl.domElement.clientWidth, gl.domElement.clientHeight];
      if (mod === "genel") adlariYerlestir(camera, en, boy, bloklar);
      if (mod === "genel" && bloklar) blokAdlariYerlestir(camera, en, boy);
      if (tamam.current && !useDepo.getState().hazir) {
        // Henüz görünmeyenler de şimdiden derlenir; ilk göründüklerinde takılma olmaz.
        void gl.compileAsync(scene, camera).catch(() => {});
        ayarla({ hazir: true });
        // Arayüz şimdi açılır; tribün adlarının yerleşmesi için bir kare daha.
        requestAnimationFrame(() => invalidate());
      }
    });
    ayarla({
      kareAl: () => {
        gl.render(scene, camera);
        return gl.domElement;
      },
    });
    invalidate();
    return () => {
      birak();
      ayarla({ kareAl: null, hazir: false });
    };
  }, [gl, scene, camera, invalidate, ayarla]);
  return null;
}

/**
 * Gece, sahanın üstündeki tek ışık projektörlerin yerini tutar: içe bakan tribünler ve çim
 * aydınlanır, cephe ile çevre karanlıkta kalır. Işık sayısı değişmez ki geçişte gölgelendiriciler
 * yeniden derlenmesin.
 */
function Isik() {
  const gece = useDepo((s) => s.gece);
  // Sokakta projektör yoktur; vitrin ve tabelalar seçilsin diye ortam aydınlanır.
  const sokakta = useDepo((s) => s.mod === "cephe");
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => invalidate(), [gece, sokakta, invalidate]);
  // Genel görünümün düz arka planı; koltukta üstünü bulutlu gökyüzü örter.
  const gok = gece ? "#090c23" : "#c3d3e4";
  return (
    <>
      <color attach="background" args={[gok]} />
      <fog attach="fog" args={[gok, 450, 1100]} />
      <hemisphereLight args={[gece ? "#93a5ea" : "#ffffff", gece ? "#2a3468" : "#a6afb9", gece ? (sokakta ? 2 : 1) : 2.1]} />
      <directionalLight position={GUNES} color={gece ? "#8ea6ff" : "#ffffff"} intensity={gece ? 0.35 : 1.6} />
      <pointLight position={[0, 58, 0]} color="#fff6e2" decay={0} distance={185} intensity={gece ? 3.5 : 0} />
    </>
  );
}

const SON_ASAMA = 6;

/** Sahneyi kare kare kurar: her aşama ayrı görevdir, sayfa kurulurken dokunuşlara yanıt verir. */
function Asamali() {
  const [asama, setAsama] = useState(0);
  const anlati = useDepo((s) => s.mod === "anlati");
  useEffect(() => {
    if (asama === SON_ASAMA) return;
    const z = setTimeout(() => setAsama(asama + 1), 0);
    return () => clearTimeout(z);
  }, [asama]);
  return (
    <>
      <Isik />
      {anlati ? <Suspense fallback={null}><AnlatiKamera /></Suspense> : <Kamera />}
      <Cozunurluk />
      <Saha />
      {asama === SON_ASAMA && <Suspense fallback={null}><Gokyuzu /></Suspense>}
      {asama > 0 && <Tribun />}
      {asama > 1 && <><UstYapi /><Cephe /></>}
      {asama > 2 && <Cati />}
      {asama > 3 && <Koltuklar />}
      {asama > 4 && <Etiketler />}
      {asama > 5 && <><Cevre /><Led /><Panolar /><Tiklama /><Isaret /><Vurgu /></>}
      <Gozlem kuruldu={asama === SON_ASAMA} />
    </>
  );
}

export default function Sahne() {
  const [ayar] = useState(() => ({
    flat: true,
    frameloop: "demand" as const,
    dpr: [1, matchMedia("(pointer: coarse)").matches ? 1.5 : 2] as [number, number],
    camera: { fov: GENEL_FOV, near: 5, far: 1800, position: [0, 200, -260] as [number, number, number] },
    gl: { antialias: true, powerPreference: "high-performance" as const },
  }));
  return (
    <Tuval ayar={ayar}>
      <Suspense fallback={null}>
        <Asamali />
      </Suspense>
    </Tuval>
  );
}
