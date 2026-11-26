import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/siteUrl";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/admin", "/teacher", "/auth", "/join/", "/live/", "/homework/", "/profile"]
    },
    sitemap: `${getSiteUrl()}/sitemap.xml`
  };
}
