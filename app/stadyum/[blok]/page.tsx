import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { preload } from "react-dom";
import { Uygulama } from "@/components/arayuz/Uygulama";
import { MODEL_URL } from "@/lib/model";
import { blokBul, bloklar, blokTanimi } from "@/lib/veri";

export const dynamicParams = false;

export function generateStaticParams() {
  return bloklar.map((b) => ({ blok: b.id }));
}

export async function generateMetadata({ params }: PageProps<"/stadyum/[blok]">): Promise<Metadata> {
  const blok = blokBul((await params).blok);
  if (!blok) return {};
  const ad = blokTanimi(blok);
  return {
    title: `${ad} manzarası`,
    description: `Chobani Stadyumu'nda (Fenerbahçe Şükrü Saracoğlu) ${ad} konumundan saha nasıl görünür? Yaklaşık manzarayı 3B gör; sıra ve koltuk düzeni resmî plan değildir.`,
    alternates: { canonical: `/stadyum/${blok.id}` },
  };
}

export default async function Sayfa({ params }: PageProps<"/stadyum/[blok]">) {
  const { blok } = await params;
  if (!blokBul(blok)) notFound();
  for (const d of ["beton", "cim"]) preload(`/doku/${d}.webp`, { as: "image" });
  if (MODEL_URL) preload(MODEL_URL, { as: "fetch", crossOrigin: "anonymous" });
  return <Uygulama baslangicBlok={blok} />;
}
