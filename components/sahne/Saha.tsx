"use client";
import { useThree } from "@react-three/fiber";
import { useDepo } from "@/lib/depo";
import { useEffect, useMemo } from "react";
import { CanvasTexture, DoubleSide, MeshLambertMaterial, RepeatWrapping, SRGBColorSpace } from "three";
import { kaleAgiYuzleri, KULUBE } from "@/lib/ayrinti";
import { catiHalka, KESIT, SAHA } from "@/lib/halka";
import { dokuluGeometri } from "./geometri";
import { dokuHazirla, useDoku } from "./malzeme";

/** Sahnedeki yönlü ışığın konumu. */
export const GUNES: [number, number, number] = [-90, 160, -60];
const PAY = 6;
const PX = 18;

/** Güneş ışığının çatı açıklığından düştüğü yer; dışı gölgede kalır. Yön, sahnedeki ışıkla aynıdır. */
function catiGolgesi(c: CanvasRenderingContext2D) {
  const kay = KESIT.cati.onY / GUNES[1];
  const acik = catiHalka(KESIT.cati.onD).map(([x, , z]) => [x - GUNES[0] * kay + SAHA.boy / 2, z - GUNES[2] * kay + SAHA.en / 2]);
  const [ox, oz] = [0, 1].map((i) => acik.reduce((t, n) => t + n[i], 0) / 12);
  // Kenar yumuşaklığı: giderek daralan on ince kat.
  for (let k = 0; k < 10; k++) {
    const o = 1 + (k - 5) * 0.008;
    c.beginPath();
    c.rect(-PAY, -PAY, SAHA.boy + 2 * PAY, SAHA.en + 2 * PAY);
    acik.forEach(([x, z], i) => c[i ? "lineTo" : "moveTo"](ox + (x - ox) * o, oz + (z - oz) * o));
    c.closePath();
    c.fillStyle = "rgb(8 20 22 / .05)";
    c.fill("evenodd");
  }
}

function cimDokusu() {
  const [g, y] = [(SAHA.boy + 2 * PAY) * PX, (SAHA.en + 2 * PAY) * PX];
  const t = document.createElement("canvas");
  [t.width, t.height] = [g, y];
  const c = t.getContext("2d")!;
  c.fillStyle = "#48702f";
  c.fillRect(0, 0, g, y);
  c.scale(PX, PX);
  c.translate(PAY, PAY);
  let tohum = 7;
  const rast = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;
  const leke = (x: number, z: number, r: number, renk: string, a: number) => {
    const d = c.createRadialGradient(x, z, 0, x, z, r);
    d.addColorStop(0, `rgb(${renk} / ${a})`);
    d.addColorStop(1, `rgb(${renk} / 0)`);
    c.fillStyle = d;
    c.fillRect(x - r, z - r, r * 2, r * 2);
  };
  // Biçim izi: şeritlerin asıl parlaklık farkı bakış yönüne bağlıdır ve çizimde eklenir.
  for (let i = 0; i < 20; i += 2) {
    c.fillStyle = "rgb(120 160 60 / .14)";
    c.fillRect((i * SAHA.boy) / 20, 0, SAHA.boy / 20, SAHA.en);
  }
  // Tonu dalgalandıran büyük lekeler; kale ağzında aşınma.
  for (let i = 0; i < 160; i++) leke(rast() * 117 - PAY, rast() * 80 - PAY, 3 + rast() * 9, i % 2 ? "30 52 14" : "132 150 66", 0.16);
  for (const x of [1.5, SAHA.boy - 1.5]) for (let i = 0; i < 14; i++) leke(x + (rast() - 0.5) * 5, SAHA.en / 2 + (rast() - 0.5) * 8, 0.8 + rast() * 1.8, "112 112 62", 0.17);
  // Kale yanlarındaki halılarda üçer adidas logosu: eğik üç çubuk, tepeleri çubuğa dik kesik.
  for (const x of [-1.6, SAHA.boy + 1.6]) for (const z of [SAHA.en / 2 - 9.5, SAHA.en / 2 + 9.5]) {
    c.fillStyle = "#0d2257";
    c.fillRect(x - 1.05, z - 4.5, 2.1, 9);
    c.save();
    c.translate(x, z);
    c.rotate(x < 0 ? Math.PI / 2 : -Math.PI / 2);
    c.fillStyle = "#fff";
    c.beginPath();
    for (const m of [-3, 0, 3]) [0.92, 1.77, 2.63].forEach((boy, i) => {
      // `w`: çubuğun taban genişliği; `boy` da onun katıdır.
      const w = 0.62;
      const [sol, ust] = [m + (i * 1.2 - 1.7) * w, 0.7 - boy * 0.866 * w];
      const sag = sol + w - (boy * w) / 2;
      c.moveTo(sol, 0.7); c.lineTo(sol + w, 0.7); c.lineTo(sag, ust); c.lineTo(sag - 0.75 * w, ust + 0.433 * w); c.closePath();
    });
    c.fill();
    c.restore();
  }
  c.strokeStyle = c.fillStyle = "#f4f7f2";
  c.lineWidth = 0.16;
  const orta = SAHA.en / 2;
  const yay = (x: number, z: number, r: number, a: number, b: number) => { c.beginPath(); c.arc(x, z, r, a, b); c.stroke(); };
  const nokta = (x: number, z: number) => { c.beginPath(); c.arc(x, z, 0.2, 0, 7); c.fill(); };
  c.strokeRect(0, 0, SAHA.boy, SAHA.en);
  c.beginPath(); c.moveTo(SAHA.boy / 2, 0); c.lineTo(SAHA.boy / 2, SAHA.en); c.stroke();
  yay(SAHA.boy / 2, orta, 9.15, 0, Math.PI * 2);
  nokta(SAHA.boy / 2, orta);
  for (const s of [0, 1]) {
    c.save();
    if (s) { c.translate(SAHA.boy, 0); c.scale(-1, 1); }
    c.strokeRect(0, orta - 20.16, 16.5, 40.32);
    c.strokeRect(0, orta - 9.16, 5.5, 18.32);
    nokta(11, orta);
    const a = Math.acos(5.5 / 9.15);
    yay(11, orta, 9.15, -a, a);
    yay(0, 0, 1, 0, Math.PI / 2);
    yay(0, SAHA.en, 1, -Math.PI / 2, 0);
    c.restore();
  }
  // Köşe vuruşu mesafe işaretleri (9,15 m) ve Fenerium önündeki teknik alanlar.
  for (const x of [0, SAHA.boy]) for (const z of [10.15, SAHA.en - 10.15]) {
    c.beginPath(); c.moveTo(x + (x ? 0.3 : -0.3), z); c.lineTo(x + (x ? 0.8 : -0.8), z); c.stroke();
  }
  c.setLineDash([0.8, 0.6]);
  for (const x of KULUBE.x) {
    const [a, b] = [SAHA.boy / 2 + x - KULUBE.boy / 2 - 1, SAHA.boy / 2 + x + KULUBE.boy / 2 + 1];
    c.beginPath(); c.moveTo(a, -PAY); c.lineTo(a, -1); c.lineTo(b, -1); c.lineTo(b, -PAY); c.stroke();
  }
  c.setLineDash([]);
  catiGolgesi(c);
  const doku = new CanvasTexture(t);
  doku.colorSpace = SRGBColorSpace;
  return doku;
}

/** Kale ağı: 12 cm göz. */
function agDokusu() {
  const t = document.createElement("canvas");
  t.width = t.height = 64;
  const c = t.getContext("2d")!;
  c.strokeStyle = "#fff";
  c.lineWidth = 9;
  c.strokeRect(0, 0, 64, 64);
  const d = new CanvasTexture(t);
  d.wrapS = d.wrapT = RepeatWrapping;
  d.repeat.set(1 / 0.12, 1 / 0.12);
  return d;
}

function KaleAglari({ anizotropi }: { anizotropi: number }) {
  const k = useMemo(() => {
    const g = dokuluGeometri(kaleAgiYuzleri());
    const doku = agDokusu();
    doku.anisotropy = anizotropi;
    return { g, doku };
  }, [anizotropi]);
  useEffect(() => () => { k.g.dispose(); k.doku.dispose(); }, [k]);
  return (
    <mesh geometry={k.g} renderOrder={1}>
      <meshBasicMaterial map={k.doku} transparent opacity={0.8} side={DoubleSide} depthWrite={false} />
    </mesh>
  );
}

export function Saha() {
  const gece = useDepo((s) => s.gece);
  const enFazla = useThree((s) => s.gl.capabilities.getMaxAnisotropy());
  const doku = useMemo(() => {
    const d = cimDokusu();
    d.anisotropy = Math.min(8, enFazla);
    return d;
  }, [enFazla]);
  const lif = useDoku("cim");
  const malzeme = useMemo(() => {
    const m = new MeshLambertMaterial({ map: doku });
    m.onBeforeCompile = (s) => {
      s.uniforms.lif = { value: dokuHazirla(lif) };
      s.fragmentShader = s.fragmentShader.replace("void main() {", "uniform sampler2D lif;\nvoid main() {").replace("#include <map_fragment>", `#include <map_fragment>
        // Yaprak dokusu iki ölçekte: yakında lif, uzakta öbek.
        vec2 metre = vMapUv * vec2(${SAHA.boy + 2 * PAY}., ${SAHA.en + 2 * PAY}.);
        vec3 yaprak = texture2D(lif, metre / 2.6).rgb * 2.;
        float obek = texture2D(lif, metre.yx / 17.).g * 2.;
        diffuseColor.rgb *= mix(vec3(1.), yaprak, .8) * mix(1., obek, .45) * 1.17;
        // Biçilen yaprak yatıktır: şerit bakana doğruysa koyu, ters yöndeyse parlak görünür.
        vec3 bakis = (vec4(normalize(vViewPosition), 0.) * viewMatrix).xyz;
        float x = (metre.x - ${PAY}.) / ${SAHA.boy / 20};
        float serit = smoothstep(-.12, .12, sin(x * 3.14159)) * 2. - 1.;
        if (x > 0. && x < 20.) diffuseColor.rgb *= 1. + serit * (.07 + .16 * bakis.x);`);
    };
    return m;
  }, [doku, lif]);
  useEffect(() => () => { doku.dispose(); malzeme.dispose(); }, [doku, malzeme]);

  return (
    <>
      <KaleAglari anizotropi={Math.min(8, enFazla)} />
      <mesh rotation-x={-Math.PI / 2} position-y={0.05} material={malzeme}>
        <planeGeometry args={[SAHA.boy + 2 * PAY, SAHA.en + 2 * PAY]} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.1}>
        <circleGeometry args={[1500, 48]} />
        <meshBasicMaterial color={gece ? "#0d1230" : "#b3c1cf"} />
      </mesh>
    </>
  );
}
