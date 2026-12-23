const alan = process.env.NEXT_PUBLIC_SITE_URL
  ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : undefined);

export const SITE_URL = alan ?? "http://localhost:3000";
/** Arama motorlarına yalnızca gerçek alan adı bağlandığında açılır. */
export const DIZINE_ACIK = Boolean(process.env.NEXT_PUBLIC_SITE_URL);
