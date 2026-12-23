"use client";
import dynamic from "next/dynamic";
import { Component, type ReactNode, useSyncExternalStore } from "react";
import { useDepo } from "@/lib/depo";

const Sahne = dynamic(() => import("./sahne/Sahne"), { ssr: false });

class HataSiniri extends Component<{ children: ReactNode }, { hata: boolean }> {
  state = { hata: false };
  static getDerivedStateFromError() {
    return { hata: true };
  }
  render() {
    if (!this.state.hata) return this.props.children;
    return (
      <Mesaj baslik="Stadyum yüklenemedi" metin="Bağlantın kesilmiş olabilir. Seçtiğin koltuk korunur.">
        <button onClick={() => location.reload()} className="mt-4 rounded-lg bg-lacivert px-5 py-3 font-bold text-white">
          Yeniden dene
        </button>
      </Mesaj>
    );
  }
}

function Mesaj({ baslik, metin, children }: { baslik: string; metin: string; children?: ReactNode }) {
  return (
    <div className="absolute inset-0 grid place-items-center p-6 text-center">
      <div className="max-w-sm">
        <p className="text-xl font-bold">{baslik}</p>
        <p className="mt-2 text-soluk">{metin}</p>
        {children}
      </div>
    </div>
  );
}

let destek: boolean | undefined;
function webglVar(): boolean {
  if (destek === undefined) {
    try {
      const gl = document.createElement("canvas").getContext("webgl2");
      destek = gl !== null;
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      destek = false;
    }
  }
  return destek;
}
const abone = () => () => {};

export function SahneYukleyici() {
  const hazir = useDepo((s) => s.hazir);
  // Sunucuda bilinmez (null); istemcide ilk çizimden sonra belli olur.
  const webgl = useSyncExternalStore<boolean | null>(abone, webglVar, () => null);
  if (webgl === false) {
    return <Mesaj baslik="Tarayıcın 3B görüntüyü açamıyor" metin="Plandan blok seçip saha merkezine uzaklığını ve yüksekliğini yine de görebilirsin." />;
  }
  return (
    <HataSiniri>
      {webgl && <Sahne />}
      {!hazir && (
        <div role="status" className="pointer-events-none absolute inset-0 grid place-items-center bg-[#c3d3e4]">
          <div className="w-48 text-center">
            <p className="font-semibold">Stadyum kuruluyor…</p>
            <div className="yukleniyor mt-3 h-1 overflow-hidden rounded-full bg-white/60" />
          </div>
        </div>
      )}
    </HataSiniri>
  );
}
