"use client";
import { useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { BufferGeometry, Float32BufferAttribute, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace, Texture, TextureLoader, VideoTexture, type WebGLRenderer } from "three";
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

function dokuAyarla(t: Texture, gl: WebGLRenderer) {
  t.wrapS = RepeatWrapping;
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
}

/**
 * Sessiz videoyu döngüyle oynatır. Sahne yalnızca yeni bir video karesi gelince çizilir.
 * Video gelene kadar, oynatılamazsa ve "hareketi azalt" açıksa afiş görünür.
 */
function VideoSerit({ g, video }: { g: BufferGeometry; video: NonNullable<LedSerit["video"]> }) {
  const hazir = useDepo((s) => s.hazir);
  // Sokaktan bu şerit görünmez; boşuna çizdirmesin.
  const oynasin = useDepo((s) => s.mod !== "cephe");
  const { gl, invalidate } = useThree();
  const [afis, setAfis] = useState<Texture | null>(null);
  const [kare, setKare] = useState<Texture | null>(null);
  const oynatici = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!hazir) return;
    let iptal = false;
    let yuklenen: Texture | null = null;
    new TextureLoader().loadAsync(video.afis).then((t) => {
      if (iptal) return t.dispose();
      dokuAyarla(t, gl);
      yuklenen = t;
      setAfis(t);
    }, () => {});
    return () => { iptal = true; yuklenen?.dispose(); setAfis(null); };
  }, [hazir, gl, video]);

  useEffect(() => {
    if (!hazir || !("requestVideoFrameCallback" in HTMLVideoElement.prototype) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const v = document.createElement("video");
    Object.assign(v, { muted: true, loop: true, playsInline: true, preload: "auto", src: video.kaynak });
    const t = new VideoTexture(v);
    dokuAyarla(t, gl);
    // Uzaktan bakınca yazılar titremesin.
    t.generateMipmaps = true;
    t.minFilter = LinearMipmapLinearFilter;
    const yeniKare = () => {
      setKare(t);
      invalidate();
      no = v.requestVideoFrameCallback(yeniKare);
    };
    let no = v.requestVideoFrameCallback(yeniKare);
    oynatici.current = v;
    return () => {
      v.cancelVideoFrameCallback(no);
      v.pause();
      v.removeAttribute("src");
      v.load();
      t.dispose();
      setKare(null);
      oynatici.current = null;
    };
  }, [hazir, gl, invalidate, video]);

  useEffect(() => {
    const v = oynatici.current;
    if (!v || !oynasin) return;
    const oynat = () => { v.play().catch(() => {}); };
    oynat();
    // Telefon düşük güç kipinde kendiliğinden oynatmayı engeller; ilk dokunuşta yeniden denenir.
    addEventListener("pointerup", oynat, { once: true });
    return () => { removeEventListener("pointerup", oynat); v.pause(); };
    // Oynatıcıyı yukarıdaki etki kurar; o yenilenince burası da yeniden çalışmalı.
  }, [hazir, gl, invalidate, video, oynasin]);

  const doku = kare ?? afis;
  useLayoutEffect(() => invalidate(), [doku, invalidate]);
  // Video ayrı gölgelendirici ister (sRGB çözümü); malzeme afişle ortak kalırsa renkler solar.
  return doku && (
    <mesh geometry={g}>
      <meshBasicMaterial key={doku.uuid} map={doku} toneMapped={false} />
    </mesh>
  );
}

export function Led() {
  const acik = useDepo((s) => s.ledAcik);
  const hazir = useDepo((s) => s.hazir);
  const { gl, invalidate } = useThree();
  const [dokular, setDokular] = useState<Texture[]>([]);
  const [no, setNo] = useState(0);
  const aglar = useMemo(() => seritler.map((s) => ({ id: s.id, video: s.video, g: geometri(s) })), []);

  // Görseller, stadyum göründükten sonra yüklenir.
  useEffect(() => {
    if (!hazir) return;
    let iptal = false;
    const yukleyici = new TextureLoader();
    Promise.allSettled(icerikler.map((i) => yukleyici.loadAsync(i.gorsel!))).then((sonuc) => {
      const d = sonuc.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
      if (iptal) return d.forEach((t) => t.dispose());
      for (const t of d) dokuAyarla(t, gl);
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

  if (!acik) return null;
  return aglar.map(({ id, video, g }) => video ? <VideoSerit key={id} g={g} video={video} /> : doku && (
    <mesh key={id} geometry={g}>
      <meshBasicMaterial map={doku} toneMapped={false} />
    </mesh>
  ));
}
