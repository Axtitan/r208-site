import type { MetadataRoute } from "next";
import { getContent } from "@/lib/pages";
import { SERVICES, SITE } from "@/site/content";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { projects, services, posts } = await getContent();
  const added = services.filter((r) => !SERVICES.some((s) => s.slug === r.slug));
  const date = (d?: Date | string | null) => (d ? new Date(d) : undefined);
  return [
    ...["/", "/services", "/projects", "/about", "/contact", "/journal", "/room", "/privacy", "/terms", "/pathways-privacy"].map((p) => ({ url: SITE + p })),
    ...[...SERVICES, ...added].map((s) => ({ url: `${SITE}/service-${s.slug}` })),
    ...projects.map((p) => ({ url: `${SITE}/project-${p.slug}`, lastModified: date(p.updatedAt) })),
    ...posts.map((p) => ({ url: `${SITE}/journal/${p.slug}`, lastModified: date(p.updatedAt) })),
  ];
}
