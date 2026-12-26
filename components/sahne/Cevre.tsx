"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import {
  BufferAttribute, BufferGeometry, Color, DoubleSide, type Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, PlaneGeometry, SphereGeometry, SRGBColorSpace, Texture, type WebGLProgramParametersWithUniforms,
} from "three";
import cevre from "@/data/cevre.json";
import { DIS_NOKTALAR } from "@/lib/noktalar";
import { useDepo } from "@/lib/depo";
import { disarida } from "@/lib/kamera";
import { TELEFON } from "./malzeme";

/** 1: gece. Bütün çevre malzemeleri ortak okur. */
const karanlik = { value: 1 };

type Parca = { nesneler: Mesh[]; birak: () => void };

/** Çevre merkezden uzaklaştıkça silinir; kesik bir kenar görünmez. `pencere` duvarlara cam çizer. */
function golgelendirici(pencere: boolean) {
  return (s: WebGLProgramParametersWithUniforms) => {
    s.uniforms.karanlik = karanlik;
    s.vertexShader = s.vertexShader
      .replace("void main() {", `varying vec2 vYer; ${pencere ? "attribute vec2 yuz; varying vec2 vYuz;" : ""}\nvoid main() {${pencere ? "vYuz = yuz * .1;" : ""}`)
      .replace("#include <project_vertex>", `#include <project_vertex>
        vec4 yer = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          yer = instanceMatrix * yer;
        #endif
        vYer = (modelMatrix * yer).xz;`);
    s.fragmentShader = s.fragmentShader
      .replace("void main() {", `varying vec2 vYer; uniform float karanlik; ${pencere ? "varying vec2 vYuz;" : ""}\nvoid main() {`)
      .replace("#include <dithering_fragment>", `${pencere ? `
        // Gece pencerelerin bir kısmı yanar.
        if (vYuz.x >= 0. && karanlik > 0.) {
          vec2 g = vYuz / vec2(2.9, 3.), f = fract(g), w = fwidth(g);
          vec2 m = step(vec2(.24, .3), f) * step(f, vec2(.74, .8));
          float yanan = step(.72, fract(sin(dot(floor(g) + floor(vYer / 18.), vec2(12.99, 78.23))) * 43758.5));
          gl_FragColor.rgb += vec3(.62, .43, .16) * karanlik * mix(m.x * m.y * yanan, .07, clamp(max(w.x, w.y) * 2. - .4, 0., 1.));
        }` : ""}
        gl_FragColor.a *= 1. - smoothstep(330., 440., length(vYer));`);
    if (pencere) s.fragmentShader = s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
      if (vYuz.x >= 0.) {
        vec2 g = vYuz / vec2(2.9, 3.), f = fract(g), w = fwidth(g) + .001;
        vec2 m = smoothstep(vec2(.24, .3), vec2(.24, .3) + w, f) * (1. - smoothstep(vec2(.74, .8) - w, vec2(.74, .8), f));
        // Uzakta tek tek seçilemeyen pencereler ortalama tona karışır.
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.03, .05, .08), .75 * mix(m.x * m.y, .25, clamp(max(w.x, w.y) * 2. - .4, 0., 1.)));
      }`);
  };
}

/** Büyük görsel arka planda çözülür; hazır bellek yüklenirken sahne takılmaz. */
async function gorsel(yol: string): Promise<Texture> {
  const r = await fetch(yol);
  if (!r.ok) throw new Error(String(r.status));
  const d = new Texture(await createImageBitmap(await r.blob(), { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" }));
  d.flipY = false;
  d.needsUpdate = true;
  return d;
}

async function yukle(): Promise<Parca> {
  const [doku, veri] = await Promise.all([
    gorsel(`/cevre/zemin${TELEFON ? "-kucuk" : ""}.webp`),
    fetch(cevre.url).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status))))),
  ]);
  // Dosya düzeni: scripts/cevre-uret.ts
  const [nk, ns, na] = new Uint32Array(veri, 0, 3);
  let o = 12;
  const al = <T,>(D: new (b: ArrayBuffer, o: number, n: number) => T, n: number, bayt: number) => { const d = new D(veri, o, n); o += n * bayt; return d; };
  const bina = new BufferGeometry();
  bina.setAttribute("position", new BufferAttribute(al(Int16Array, nk * 3, 2), 3));
  bina.setAttribute("yuz", new BufferAttribute(al(Int16Array, nk * 2, 2), 2));
  bina.setIndex(new BufferAttribute(al(Uint16Array, ns, 2), 1));
  const agac = al(Int16Array, na * 3, 2);
  bina.setAttribute("color", new BufferAttribute(al(Uint8Array, nk * 3, 1), 3, true));

  doku.colorSpace = SRGBColorSpace;
  doku.anisotropy = TELEFON ? 4 : 8;
  const zemin = new Mesh(new PlaneGeometry(cevre.yari * 2, cevre.yari * 2), new MeshBasicMaterial({ map: doku, transparent: true, depthWrite: false }));
  // Görselde sağ -x, yukarı +z'dir.
  zemin.rotation.set(-Math.PI / 2, 0, Math.PI);
  zemin.position.y = -0.04;
  zemin.renderOrder = -3;

  const duvar = new MeshLambertMaterial({ vertexColors: true, flatShading: true, side: DoubleSide, transparent: true });
  duvar.onBeforeCompile = golgelendirici(true);
  const binalar = new Mesh(bina, duvar);
  binalar.scale.setScalar(0.1);

  const yaprak = new MeshLambertMaterial({ flatShading: true, transparent: true });
  yaprak.onBeforeCompile = golgelendirici(false);
  // Sokaktan bakılan noktanın dibindeki ağaç bütün manzarayı kapatırdı.
  const uygun = Array.from({ length: Math.min(na, TELEFON ? 350 : na) }, (_, i) => i)
    .filter((i) => !DIS_NOKTALAR.some(({ goz, bak }) => [0, 0.5, 1].some((t) => Math.hypot(agac[i * 3] / 10 - goz[0] - (bak[0] - goz[0]) * t, agac[i * 3 + 1] / 10 - goz[2] - (bak[2] - goz[2]) * t) < 15)));
  const sayi = uygun.length;
  const agaclar = new InstancedMesh(new SphereGeometry(1, 6, 4), yaprak, sayi);
  const m = new Matrix4();
  const renk = new Color();
  for (const [sira, i] of uygun.entries()) {
    const [x, z, r] = [agac[i * 3] / 10, agac[i * 3 + 1] / 10, agac[i * 3 + 2] / 10];
    agaclar.setMatrixAt(sira, m.makeRotationY(i).scale({ x: r, y: r * 1.25, z: r } as never).setPosition(x, r * 1.35, z));
    agaclar.setColorAt(sira, renk.setHSL(0.21 + ((i * 7) % 10) * 0.008, 0.34, 0.19 + ((i * 13) % 11) * 0.011));
  }
  const nesneler = [zemin, binalar, agaclar];
  for (const n of nesneler) {
    n.raycast = () => {};
    n.frustumCulled = false;
  }
  binalar.renderOrder = agaclar.renderOrder = -2;
  return {
    nesneler,
    birak: () => {
      doku.dispose();
      agaclar.dispose();
      nesneler.forEach((n) => { n.geometry.dispose(); (n.material as MeshBasicMaterial).dispose(); });
    },
  };
}

/** Stadyumun çevresi. Dışarıdan ilk bakışta, stadyum göründükten sonra yüklenir; koltukta çizilmez. */
export function Cevre() {
  const invalidate = useThree((s) => s.invalidate);
  const gerek = useDepo((s) => s.hazir && s.mod !== "koltuk");
  const [istendi, setIstendi] = useState(false);
  const [parca, setParca] = useState<Parca | null>(null);
  const grup = useRef<Group>(null);
  if (gerek && !istendi) setIstendi(true);
  const gece = useDepo((s) => s.gece);
  useEffect(() => {
    karanlik.value = gece ? 1 : 0;
    (parca?.nesneler[0].material as MeshBasicMaterial | undefined)?.color.set(gece ? "#46538f" : "#ffffff");
    invalidate();
  }, [parca, gece, invalidate]);

  useEffect(() => {
    if (!istendi) return;
    let iptal = false;
    let yuklenen: Parca | null = null;
    // Çevre süslemedir: gelmezse stadyum düz zeminde kalır.
    yukle().then((p) => {
      yuklenen = p;
      if (iptal) return p.birak();
      setParca(p);
      invalidate();
    }, () => {});
    return () => {
      iptal = true;
      yuklenen?.birak();
    };
  }, [istendi, invalidate]);

  useFrame(({ camera }) => {
    if (grup.current) grup.current.visible = disarida(camera.position);
  });
  return parca && <group ref={grup}>{parca.nesneler.map((n) => <primitive key={n.uuid} object={n} />)}</group>;
}
