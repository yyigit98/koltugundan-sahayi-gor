import type { MetadataRoute } from "next";
import { DIZINE_ACIK, SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  if (!DIZINE_ACIK) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE_URL}/sitemap.xml` };
}
