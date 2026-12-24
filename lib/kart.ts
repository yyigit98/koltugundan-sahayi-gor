import { useDepo } from "./depo";

/** Görünen kareyi, altında koltuk bilgisi olan bir PNG karta dönüştürür. */
export async function kartIndir(baslik: string, alt: string, dosya: string) {
  const kaynak = useDepo.getState().kareAl?.();
  if (!kaynak) return;
  const G = 1600, Y = 1000, SERIT = 170;
  const t = document.createElement("canvas");
  [t.width, t.height] = [G, Y];
  const c = t.getContext("2d")!;
  const olcek = Math.max(G / kaynak.width, (Y - SERIT) / kaynak.height);
  const [sg, sy] = [G / olcek, (Y - SERIT) / olcek];
  c.drawImage(kaynak, (kaynak.width - sg) / 2, (kaynak.height - sy) / 2, sg, sy, 0, 0, G, Y - SERIT);
  c.fillStyle = "#090c23";
  c.fillRect(0, Y - SERIT, G, SERIT);
  c.fillStyle = "#ffd21f";
  c.fillRect(0, Y - SERIT, G, 8);
  const aile = getComputedStyle(document.body).fontFamily;
  c.font = `800 58px ${aile}`;
  c.fillText(baslik, 56, Y - 82);
  c.font = `500 30px ${aile}`;
  c.fillStyle = "#ffffff";
  c.fillText(alt, 56, Y - 34);
  const veri = await new Promise<Blob | null>((tamam) => t.toBlob(tamam, "image/png"));
  if (!veri) return;
  // Telefonda paylaşım menüsü açılır: "Görüntüyü kaydet" ile doğrudan fotoğraflara gider.
  const resim = new File([veri], dosya, { type: "image/png" });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [resim] })) {
    try {
      return await navigator.share({ files: [resim] });
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
    }
  }
  const url = URL.createObjectURL(veri);
  const a = Object.assign(document.createElement("a"), { href: url, download: dosya });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
