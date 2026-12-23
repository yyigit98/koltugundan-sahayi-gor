"use client";
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { CanvasTexture, DoubleSide, RepeatWrapping, SRGBColorSpace } from "three";
import { kaleAgiYuzleri, KULUBE } from "@/lib/ayrinti";
import { SAHA } from "@/lib/halka";
import { dokuluGeometri } from "./geometri";

const PAY = 6;
const PX = 18;

function cimDokusu() {
  const [g, y] = [(SAHA.boy + 2 * PAY) * PX, (SAHA.en + 2 * PAY) * PX];
  const t = document.createElement("canvas");
  [t.width, t.height] = [g, y];
  const c = t.getContext("2d")!;
  c.fillStyle = "#4a7d2f";
  c.fillRect(0, 0, g, y);
  c.scale(PX, PX);
  c.translate(PAY, PAY);
  // Biçim izi: enine koyu-açık şeritler, üstünde boyuna daha hafif bir geçiş.
  for (let i = 0; i < 20; i += 2) {
    c.fillStyle = "#578d36";
    c.fillRect((i * SAHA.boy) / 20, 0, SAHA.boy / 20, SAHA.en);
  }
  for (let i = 0; i < 12; i += 2) {
    c.fillStyle = "rgb(255 255 200 / .05)";
    c.fillRect(0, (i * SAHA.en) / 12, SAHA.boy, SAHA.en / 12);
  }
  // Çim dokusu: çok hafif, sabit tohumlu benek.
  let tohum = 7;
  const rast = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26000; i++) {
    c.fillStyle = i % 2 ? "rgb(20 50 0 / .07)" : "rgb(210 230 120 / .05)";
    c.fillRect(rast() * (SAHA.boy + 2 * PAY) - PAY, rast() * (SAHA.en + 2 * PAY) - PAY, 0.14, 0.32);
  }
  // Kale yanlarındaki halılar.
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = "800 1.3px system-ui, sans-serif";
  for (const x of [-1.6, SAHA.boy + 1.6]) for (const z of [SAHA.en / 2 - 9.5, SAHA.en / 2 + 9.5]) {
    c.fillStyle = "#0d2257";
    c.fillRect(x - 1.05, z - 4.5, 2.1, 9);
    c.save();
    c.translate(x, z);
    c.rotate(x < 0 ? Math.PI / 2 : -Math.PI / 2);
    c.fillStyle = "#ffd21f";
    c.fillText("SAHAYI GÖR", 0, 0.08);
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
  const enFazla = useThree((s) => s.gl.capabilities.getMaxAnisotropy());
  const doku = useMemo(() => {
    const d = cimDokusu();
    d.anisotropy = Math.min(8, enFazla);
    return d;
  }, [enFazla]);
  useEffect(() => () => doku.dispose(), [doku]);

  return (
    <>
      <KaleAglari anizotropi={Math.min(8, enFazla)} />
      <mesh rotation-x={-Math.PI / 2} position-y={0.05}>
        <planeGeometry args={[SAHA.boy + 2 * PAY, SAHA.en + 2 * PAY]} />
        <meshLambertMaterial map={doku} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.1}>
        <circleGeometry args={[1500, 48]} />
        <meshBasicMaterial color="#b3c1cf" />
      </mesh>
    </>
  );
}
