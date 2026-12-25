"use client";
import { useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { BufferGeometry, Float32BufferAttribute, RepeatWrapping, SRGBColorSpace, Texture, TextureLoader } from "three";
import { useDepo } from "@/lib/depo";
import type { LedSerit } from "@/lib/tipler";
import { led } from "@/lib/veri";
import { ledSeridi } from "@/lib/yapi";

/** Görseli olmayan içerik hiç sıraya girmez: boş reklam alanı görünmez. */
const icerikler = led.icerikler.filter((i) => i.gorsel !== null);
const seritler = led.seritler.filter((s) => s.aktif);

function geometri(serit: LedSerit) {
  const s = ledSeridi(serit);
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(s.konum, 3));
  g.setAttribute("uv", new Float32BufferAttribute(s.uv, 2));
  g.setIndex(s.sira);
  return g;
}

export function Led() {
  const acik = useDepo((s) => s.ledAcik);
  const hazir = useDepo((s) => s.hazir);
  const { gl, invalidate } = useThree();
  const [dokular, setDokular] = useState<Texture[]>([]);
  const [no, setNo] = useState(0);
  const aglar = useMemo(() => seritler.map((s) => ({ id: s.id, g: geometri(s) })), []);

  // Görseller, stadyum göründükten sonra yüklenir.
  useEffect(() => {
    if (!hazir) return;
    let iptal = false;
    const yukleyici = new TextureLoader();
    Promise.allSettled(icerikler.map((i) => yukleyici.loadAsync(i.gorsel!))).then((sonuc) => {
      const d = sonuc.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
      if (iptal) return d.forEach((t) => t.dispose());
      for (const t of d) {
        t.wrapS = RepeatWrapping;
        t.colorSpace = SRGBColorSpace;
        t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
      }
      setDokular(d);
    });
    return () => { iptal = true; };
  }, [hazir, gl]);
  useEffect(() => () => dokular.forEach((t) => t.dispose()), [dokular]);

  // Her değişim tek kare çizdirir. "Hareketi azalt" açıksa içerik sabit kalır.
  useEffect(() => {
    if (!acik || dokular.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const z = setTimeout(() => setNo((n) => (n + 1) % dokular.length), icerikler[no % icerikler.length].sure * 1000);
    return () => clearTimeout(z);
  }, [acik, dokular, no]);

  const doku = dokular[no % Math.max(1, dokular.length)];
  // Malzeme değişince kütüphane de çizim ister. useEffect ayrı bir anda çalışır ve yavaş makinede ikinci bir kare çizdirirdi.
  useLayoutEffect(() => invalidate(), [doku, acik, invalidate]);

  if (!acik || !doku) return null;
  return aglar.map(({ id, g }) => (
    <mesh key={id} geometry={g}>
      <meshBasicMaterial map={doku} toneMapped={false} />
    </mesh>
  ));
}
