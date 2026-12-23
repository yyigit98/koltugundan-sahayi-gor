"use client";
import { useLoader } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { DoubleSide, MeshLambertMaterial, NoColorSpace, RepeatWrapping, Texture, TextureLoader } from "three";

export const TELEFON = typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches;

const yol = (ad: string) => `/doku/${ad}.webp`;
// Sahne kodu iner inmez ikisi birden istenir; kurulum aşamaları birbirini beklemez.
if (typeof window !== "undefined") for (const ad of ["beton", "cim"]) useLoader.preload(TextureLoader, yol(ad));

export function useDoku(ad: "beton" | "cim"): Texture {
  return useLoader(TextureLoader, yol(ad)) as Texture;
}

export function dokuHazirla(d: Texture): Texture {
  if (d.wrapS !== RepeatWrapping) {
    d.wrapS = d.wrapT = RepeatWrapping;
    d.colorSpace = NoColorSpace;
    d.anisotropy = TELEFON ? 4 : 8;
    d.needsUpdate = true;
  }
  return d;
}

/**
 * Köşe renkli yüzeylere beton dokusu. Doku iki ölçekte okunur: yakında tane ve gözenek, uzakta
 * leke; böylece tekrar belli olmaz. `guc` 0-1 arası, dokunun ne kadar belirgin olduğudur.
 */
export function useBeton(guc: number, ek: Partial<ConstructorParameters<typeof MeshLambertMaterial>[0]> = {}): MeshLambertMaterial {
  const doku = useDoku("beton");
  const malzeme = useMemo(() => {
    const m = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide, map: dokuHazirla(doku), ...ek });
    // Kabartma yalnızca yakında fark edilir; telefonda çizim süresi için kapalıdır.
    if (!TELEFON && guc === 1) Object.assign(m, { bumpMap: doku, bumpScale: 1.4 });
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", `
        float ince = texture2D(map, vMapUv).r / .87;
        float genis = texture2D(map, vMapUv * .17).r / .87;
        diffuseColor.rgb *= mix(1., ince * genis, ${guc.toFixed(2)});`);
    };
    m.customProgramCacheKey = () => `beton${guc}`;
    return m;
    // Ek ayarlar bileşen boyunca sabittir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doku, guc]);
  useEffect(() => () => malzeme.dispose(), [malzeme]);
  return malzeme;
}
