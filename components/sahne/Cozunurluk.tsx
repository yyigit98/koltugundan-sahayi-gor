"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { Matrix4 } from "three";

/** Hareket sırasında denenen çözünürlük oranları; ilki tam çözünürlüktür. */
const KADEME = [1, 0.75, 0.6, 0.45];
/** Bu süreyi aşan kare akıcı sayılmaz, ms. */
const YAVAS_KARE = 21;
const ORNEK = 6;
const bakis = new Matrix4();

/**
 * Akıcılık: kamera hareket ederken kareler gecikirse çözünürlük kademe kademe düşer, durunca
 * sahne bir kez tam çözünürlükte yeniden çizilir. Yetişen ekran kartında hiçbir şey değişmez.
 */
export function Cozunurluk() {
  const { gl, invalidate } = useThree();
  const tam = useThree((s) => s.viewport.dpr);
  const d = useRef({ kademe: 0, son: 0, sureler: [] as number[], onceki: new Matrix4(), dur: 0 as ReturnType<typeof setTimeout> | 0 });
  useEffect(() => {
    const durum = d.current;
    return () => clearTimeout(durum.dur);
  }, []);

  useFrame(({ camera }) => {
    const s = d.current;
    const simdi = performance.now();
    camera.updateMatrixWorld();
    // Koltukta yakınlaşmak kamerayı oynatmaz, yalnızca görüş açısını değiştirir; o da harekettir.
    bakis.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const hareketli = !s.onceki.equals(bakis);
    s.onceki.copy(bakis);
    if (!hareketli) {
      s.son = 0;
      if (!s.dur && gl.getPixelRatio() !== tam) gl.setPixelRatio(tam);
      return;
    }
    if (s.son) s.sureler.push(simdi - s.son);
    // Kareler çok gecikiyorsa altıncıyı beklemeden karar verilir.
    if (s.sureler.length >= ORNEK || (s.sureler.length > 2 && Math.min(...s.sureler) > 50)) {
      const orta = s.sureler.sort((a, b) => a - b)[s.sureler.length >> 1];
      s.sureler = [];
      if (orta > YAVAS_KARE) s.kademe = Math.min(KADEME.length - 1, s.kademe + (orta > 50 ? 2 : 1));
    }
    s.son = simdi;
    const oran = tam * KADEME[s.kademe];
    if (gl.getPixelRatio() !== oran) gl.setPixelRatio(oran);
    clearTimeout(s.dur);
    s.dur = 0;
    if (s.kademe) s.dur = setTimeout(() => { s.dur = 0; invalidate(); }, 180);
  });
  return null;
}
