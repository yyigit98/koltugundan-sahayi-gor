"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Color, DoubleSide, InstancedMesh, Matrix4, MeshLambertMaterial, MeshPhongMaterial, Sphere, Vector3 } from "three";
import { useDepo } from "@/lib/depo";
import { koltukRengi } from "@/lib/desen";
import { KESIT } from "@/lib/halka";
import { blokAdedi, koltukKonumu, sahaYonu } from "@/lib/koltuk";
import type { Blok, RenkAdi } from "@/lib/tipler";
import { bloklar, desenBul } from "@/lib/veri";
import { ekKoltuklar } from "@/lib/ayrinti";
import { TELEFON } from "./malzeme";
import { kolcak, koltukAyrintili, koltukCokUzak, koltukDokusu, koltukUzak, koltukYakin, metalAyak } from "./geometri";

const RENK: Record<RenkAdi, string> = { lacivert: "#1e2f59", sari: "#ffd21f", beyaz: "#c9ced6" };
/** Hazır çevrilmiş renkler: 47 bin koltukta metinden çevirmek yavaş telefonda açılışı geciktirir. */
const BOYA = { lacivert: new Color(RENK.lacivert), sari: new Color(RENK.sari), beyaz: new Color(RENK.beyaz) };
/** Bu uzaklıktan sonra blok 4 üçgenlik koltukla çizilir, metre. */
const YAKIN = TELEFON ? 12 : 20;
/** Telefonda bundan uzak blokların koltuğu iki üçgendir; küçük ekranda bir pikselden azdır. */
const COK_UZAK = TELEFON ? 170 : Infinity;
/** Kavisli ve dokulu koltuk yalnızca gözün bu kadar çevresinde çizilir. */
const AYRINTI = TELEFON ? 5 : 8;
const HAVUZ = 700;
/** Blok görünümünde alt kat açılır: iki kat, plandaki gibi ayrı tonda durur. */
const ALT_ISIK = "#16489a";

/** Üst tribünde kabuk sırtlı, metal ayaklı koltuk (1); alt tribün ve localarda kolçaklı koltuk (0). */
const tip = (b: Blok) => (b.kat === "ust" ? 1 : 0);

/** Kale arkasında üst katın altına giren son alt sıralar boşluğa doğru kararır. */
function ustKatGolgesi(blok: Blok, no: number): number {
  if (blok.kat !== "alt" || (blok.tribun !== "kuzey" && blok.tribun !== "guney")) return 1;
  const iceride = KESIT.alt.d + (no - 1) * KESIT.alt.derinlik - (KESIT.kaleUst.d - 0.5);
  return iceride <= -0.8 ? 1 : Math.max(0.4, 0.82 - 0.18 * (iceride + 0.8));
}

function blokAgi(blok: Blok, malzeme: MeshLambertMaterial, uzak: ReturnType<typeof koltukUzak>) {
  const ag = new InstancedMesh(uzak, malzeme, blokAdedi(blok));
  const m = new Matrix4();
  const renk = new Color();
  const desen = desenBul(blok);
  let i = 0;
  for (const s of blok.siralar) {
    const [nx, nz] = sahaYonu(s);
    const golge = ustKatGolgesi(blok, s.no);
    for (let k = s.ilkKoltuk; k < s.ilkKoltuk + s.adet; k++) {
      const [x, y, z] = koltukKonumu(s, k);
      m.set(nz, 0, nx, x, 0, 1, 0, y, -nx, 0, nz, z, 0, 0, 0, 1);
      ag.setMatrixAt(i, m);
      // Koltuktan koltuğa küçük ton farkı, düz boyalı bir yüzey gibi durmasını önler.
      const ton = (0.9 + (((k * 73 + s.no * 151) % 17) / 17) * 0.2) * golge;
      ag.setColorAt(i++, renk.copy(BOYA[koltukRengi(blok, desen, s, k)]).multiplyScalar(ton));
    }
  }
  // Küre köşelerden bulunur; üç boyutlu kütüphanenin tek tek koltuk taraması gerekmez.
  const kose = [blok.siralar[0], blok.siralar[blok.siralar.length - 1]].flatMap((x) => [x.bas, x.son]).map((n) => new Vector3(...n));
  ag.boundingSphere = new Sphere().setFromPoints(kose);
  ag.boundingSphere.radius += 2;
  ag.raycast = () => {};
  return ag;
}

/** Gözün çevresindeki koltukların ayrıntılı kopyası: kabuk ile kolçak/ayak aynı konumları paylaşır. */
function havuzKur(kabuk: boolean, aksamMalzemesi: MeshLambertMaterial) {
  const doku = koltukDokusu(kabuk);
  const koltuk = new InstancedMesh(koltukAyrintili(kabuk), new MeshPhongMaterial({ side: DoubleSide, map: doku, specular: "#5b6470", shininess: 34 }), HAVUZ);
  const aksam = new InstancedMesh(kabuk ? metalAyak() : kolcak(), aksamMalzemesi, 0);
  aksam.instanceMatrix = koltuk.instanceMatrix;
  koltuk.setColorAt(0, new Color());
  for (const a of [koltuk, aksam]) {
    a.frustumCulled = false;
    a.visible = false;
    a.raycast = () => {};
  }
  return { doku, koltuk, aksam };
}

type Gizli = { ag: InstancedMesh; i: number; m: Float32Array };

/** Yakındaki koltukları blok ağından havuza taşır; önceki taşınanları yerine koyar. */
function havuzaTasi(aglar: InstancedMesh[], havuzlar: ReturnType<typeof havuzKur>[], gizli: Gizli[], goz: Vector3) {
  const degisen = new Set<InstancedMesh>();
  for (const { ag, i, m } of gizli) {
    (ag.instanceMatrix.array as Float32Array).set(m, i * 16);
    degisen.add(ag);
  }
  gizli.length = 0;
  const sayi = [0, 0];
  aglar.forEach((ag, b) => {
    if (goz.distanceTo(ag.boundingSphere!.center) - ag.boundingSphere!.radius > AYRINTI) return;
    const t = tip(bloklar[b]);
    const { koltuk } = havuzlar[t];
    const dizi = ag.instanceMatrix.array as Float32Array;
    for (let i = 0; i < ag.count && sayi[t] < HAVUZ; i++) {
      const o = i * 16;
      if ((dizi[o + 12] - goz.x) ** 2 + (dizi[o + 13] - goz.y) ** 2 + (dizi[o + 14] - goz.z) ** 2 > AYRINTI ** 2) continue;
      const m = dizi.slice(o, o + 16);
      koltuk.instanceMatrix.array.set(m, sayi[t] * 16);
      koltuk.instanceColor!.array.set((ag.instanceColor!.array as Float32Array).subarray(i * 3, i * 3 + 3), sayi[t]++ * 3);
      gizli.push({ ag, i, m });
      // Ölçeği sıfırlanan kopya çizilmez.
      dizi.fill(0, o, o + 12);
      degisen.add(ag);
    }
  });
  degisen.forEach((ag) => { ag.instanceMatrix.needsUpdate = true; });
  havuzlar.forEach(({ koltuk, aksam }, t) => {
    koltuk.count = aksam.count = sayi[t];
    koltuk.visible = aksam.visible = sayi[t] > 0;
    koltuk.instanceMatrix.needsUpdate = true;
    koltuk.instanceColor!.needsUpdate = true;
  });
}

function ekAgi(malzeme: MeshLambertMaterial, geometri: ReturnType<typeof koltukUzak>) {
  const liste = ekKoltuklar();
  const ag = new InstancedMesh(geometri, malzeme, liste.length);
  const m = new Matrix4();
  const renk = new Color(RENK.lacivert);
  liste.forEach(({ p: [x, y, z], n: [nx, nz] }, i) => {
    ag.setMatrixAt(i, m.set(nz, 0, nx, x, 0, 1, 0, y, -nx, 0, nz, z, 0, 0, 0, 1));
    ag.setColorAt(i, renk);
  });
  ag.raycast = () => {};
  return ag;
}

export function Koltuklar() {
  const kaynak = useMemo(() => {
    const yakin = koltukYakin();
    const uzak = koltukUzak();
    const cokUzak = koltukCokUzak();
    const malzeme = new MeshLambertMaterial({ side: DoubleSide, vertexColors: true });
    const altMalzeme = malzeme.clone();
    const aksamMalzemesi = new MeshLambertMaterial({ side: DoubleSide, color: "#dfe5ea" });
    return {
      yakin, uzak, cokUzak, malzeme, altMalzeme, aksamMalzemesi, gizli: [] as Gizli[],
      aglar: bloklar.map((b) => blokAgi(b, b.kat === "alt" ? altMalzeme : malzeme, uzak)),
      havuzlar: [false, true].map((kabuk) => havuzKur(kabuk, aksamMalzemesi)),
      ek: ekAgi(malzeme, uzak),
    };
  }, []);
  const blokta = useDepo((s) => s.bloklar && s.mod === "genel");
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    kaynak.altMalzeme.emissive.set(blokta ? ALT_ISIK : "#000000");
    invalidate();
  }, [kaynak, blokta, invalidate]);
  const son = useRef(new Vector3(Infinity, 0, 0));
  const kare = useRef(new Vector3());

  useEffect(() => () => {
    [...kaynak.aglar, kaynak.ek].forEach((a) => a.dispose());
    for (const { doku, koltuk, aksam } of kaynak.havuzlar) {
      [doku, koltuk.geometry, aksam.geometry, koltuk.material as MeshPhongMaterial, koltuk, aksam].forEach((x) => x.dispose());
    }
    [kaynak.yakin, kaynak.uzak, kaynak.cokUzak, kaynak.malzeme, kaynak.altMalzeme, kaynak.aksamMalzemesi].forEach((x) => x.dispose());
  }, [kaynak]);

  useFrame(({ camera }) => {
    // Yol boyunca her karede değil, epey ilerleyince ve durunca: her taşıma koltuk verisini ekran kartına yeniden yollar.
    const adim = camera.position.distanceToSquared(kare.current);
    kare.current.copy(camera.position);
    const yol = camera.position.distanceToSquared(son.current);
    if (yol < 0.04 || (adim > 0.0004 && yol < 4)) return;
    son.current.copy(camera.position);
    for (const a of kaynak.aglar) {
      const kure = a.boundingSphere!;
      const mesafe = camera.position.distanceTo(kure.center) - kure.radius;
      a.geometry = mesafe < YAKIN ? kaynak.yakin : mesafe < COK_UZAK ? kaynak.uzak : kaynak.cokUzak;
    }
    havuzaTasi(kaynak.aglar, kaynak.havuzlar, kaynak.gizli, camera.position);
    // Ek koltuklar genel görünümde seçilmez.
    kaynak.ek.visible = camera.position.length() < 140;
  });

  return (
    <>
      {[...kaynak.aglar, ...kaynak.havuzlar.flatMap((h) => [h.koltuk, h.aksam]), kaynak.ek].map((a) => <primitive key={a.uuid} object={a} />)}
    </>
  );
}
