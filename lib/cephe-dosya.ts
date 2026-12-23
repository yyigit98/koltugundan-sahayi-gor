import type { Ag } from "./yapi.ts";

/**
 * Önceden hesaplanan cephe ağının dosya düzeni: [dörtgen, yazı köşesi] sayıları, yazı konumları ve
 * uv'leri (Float32), dörtgen köşeleri (Int16, cm), köşe renkleri (karekökü alınmış bayt), doku bayrağı.
 */
export type CepheDosyasi = { ag: Ag; yazi: { konum: number[]; uv: number[] } };
/** Cizici her dörtgeni [0, 1, 2, 0, 2, 3] sırasıyla altı köşe yazar. */
const KOSE = [0, 1, 2, 0, 2, 3];
const TEK = [0, 1, 2, 5];

export function paketle({ ag, yazi }: CepheDosyasi): Uint8Array {
  const [nd, ny] = [ag.konum.length / 18, yazi.uv.length / 2];
  const konum = new Int16Array(nd * 12), renk = new Uint8Array(nd * 12), doku = new Uint8Array(nd);
  for (let d = 0; d < nd; d++) {
    TEK.forEach((k, i) => {
      for (let e = 0; e < 3; e++) {
        const o = d * 18 + k * 3 + e;
        konum[d * 12 + i * 3 + e] = Math.round(ag.konum[o] * 100);
        renk[d * 12 + i * 3 + e] = Math.round(Math.sqrt(Math.min(1, ag.renk[o])) * 255);
      }
    });
    doku[d] = ag.dokulu![d * 6];
  }
  const parca = [new Uint32Array([nd, ny]), new Float32Array(yazi.konum), new Float32Array(yazi.uv), konum, renk, doku];
  const b = new Uint8Array(parca.reduce((t, p) => t + p.byteLength, 0));
  let o = 0;
  for (const p of parca) { b.set(new Uint8Array(p.buffer), o); o += p.byteLength; }
  return b;
}

export function coz(veri: ArrayBuffer): CepheDosyasi {
  const [nd, ny] = new Uint32Array(veri, 0, 2);
  const yk = new Float32Array(veri, 8, ny * 3), yu = new Float32Array(veri, 8 + ny * 12, ny * 2);
  const o = 8 + ny * 20;
  const k = new Int16Array(veri, o, nd * 12), r = new Uint8Array(veri, o + nd * 24, nd * 12), d = new Uint8Array(veri, o + nd * 36, nd);
  const [konum, renk, dokulu] = [new Float32Array(nd * 18), new Float32Array(nd * 18), new Uint8Array(nd * 6)];
  for (let i = 0; i < nd * 6; i++) {
    const q = Math.floor(i / 6);
    const s = q * 12 + KOSE[i % 6] * 3;
    for (let e = 0; e < 3; e++) {
      konum[i * 3 + e] = k[s + e] / 100;
      renk[i * 3 + e] = (r[s + e] / 255) ** 2;
    }
    dokulu[i] = d[q];
  }
  return { ag: { konum, renk, dokulu }, yazi: { konum: [...yk], uv: [...yu] } };
}
