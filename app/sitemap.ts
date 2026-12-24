import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { bloklar } from "@/lib/veri";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/stadyum", ...bloklar.map((b) => `/stadyum/${b.id}`), "/kaynaklar"].map((yol) => ({ url: SITE_URL + yol }));
}
