import type { Metadata } from "next";
import { preload } from "react-dom";
import { Uygulama } from "@/components/arayuz/Uygulama";
import { MODEL_URL } from "@/lib/model";

export const metadata: Metadata = { alternates: { canonical: "/stadyum" } };

export default function Sayfa() {
  for (const d of ["beton", "cim"]) preload(`/doku/${d}.webp`, { as: "image" });
  if (MODEL_URL) preload(MODEL_URL, { as: "fetch", crossOrigin: "anonymous" });
  return <Uygulama />;
}
