/**
 * Public origin used for absolute URLs (sitemap, Open Graph). Set NEXT_PUBLIC_SITE_URL in
 * production; Vercel's production domain is used as a fallback, then localhost.
 */
export function getSiteUrl() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  const candidate = configured || (vercel ? `https://${vercel}` : "http://localhost:3000");
  try {
    const url = new URL(candidate);
    return url.protocol === "https:" || url.protocol === "http:" ? url.origin : "http://localhost:3000";
  } catch {
    return "http://localhost:3000";
  }
}
