import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { projectAssets } from "@/db/schema";
import { getContent, guard, html, notFound } from "@/lib/pages";
import type { AssetView } from "@/site/site";

export const dynamic = "force-dynamic";

/* The pictures and downloads added to a project in the admin panel (without their contents). */
async function assetsOf(projectId: number): Promise<AssetView[]> {
  return db
    .select({
      id: projectAssets.id, kind: projectAssets.kind, filename: projectAssets.filename,
      mimeType: projectAssets.mimeType, size: projectAssets.size, caption: projectAssets.caption,
    })
    .from(projectAssets)
    .where(eq(projectAssets.projectId, projectId))
    .orderBy(asc(projectAssets.sortOrder), asc(projectAssets.id));
}

const moved = (location: string) => new Response(null, { status: 308, headers: { location } });

async function page(name: string): Promise<Response | null> {
  const { site, projects, quotes, ok } = await getContent();
  if (name === "about" || name === "contact" || name === "privacy" || name === "pathways-privacy" || name === "terms" || name === "status" || name === "room" || name === "services") return html(site[name](), { ok });
  if (name === "projects") return html(site.projects(projects, quotes), { ok });
  if (name.startsWith("service-")) {
    const body = site.service(name.slice(8), projects);
    return body ? html(body, { ok }) : null;
  }
  if (name.startsWith("project-")) {
    const i = projects.findIndex((p) => p.slug === name.slice(8));
    if (i < 0) return null;
    const id = (projects[i] as { id?: number }).id;
    return html(site.project(projects[i], id ? await assetsOf(id) : [], projects.length > 1 ? projects[(i + 1) % projects.length] : null), { ok });
  }
  return null;
}

/* Every page except the home page, the journal and the admin panel. The addresses used to end in .html; those are sent on
   to the short ones for good. Anything else gets the "page not found" page. */
export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const last = path[path.length - 1];
  if (path.length > 1 || (last.includes(".") && !last.endsWith(".html"))) {
    return /\.(?!html)[a-z0-9]+$/i.test(last) ? new Response("Not found", { status: 404 }) : notFound();
  }
  const name = last.replace(/\.html$/, "");
  if (name === "home" || name === "index") return moved("/");
  return guard(async () => {
    const found = await page(name);
    if (!found) return notFound();
    return last === name ? found : moved("/" + name);
  });
}
