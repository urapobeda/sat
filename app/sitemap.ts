import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/siteUrl";

// Only public pages that work without an account; private and teacher pages stay out.
const PUBLIC_PAGES: { path: string; priority: number }[] = [
  { path: "/", priority: 1 },
  { path: "/question-bank", priority: 0.9 },
  { path: "/question-bank/math", priority: 0.8 },
  { path: "/question-bank/reading-writing", priority: 0.8 },
  { path: "/tests", priority: 0.8 },
  { path: "/past-papers", priority: 0.7 },
  { path: "/tools/sat-score-calculator", priority: 0.8 },
  { path: "/materials", priority: 0.5 }
];

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = getSiteUrl();
  return PUBLIC_PAGES.map(({ path, priority }) => ({
    url: `${origin}${path === "/" ? "" : path}`,
    changeFrequency: "weekly",
    priority
  }));
}
