import type { MetadataRoute } from "next";
import { SITE } from "@/site/content";

/* Everyone may read the public pages, AI assistants and their search crawlers included. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/admin"] }],
    sitemap: `${SITE}/sitemap.xml`,
  };
}
