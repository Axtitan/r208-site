import { db } from "@/db";
import { projectAssets, projects, type ProjectLink, type ProjectSection } from "@/db/schema";
import { isAdmin, unauthorized } from "@/lib/auth";
import { rowId } from "@/lib/ids";
import { isPreviewUrl, isSafeUrl } from "@/site/site";
import { asc, eq, and, ne } from "drizzle-orm";

export const dynamic = "force-dynamic";

async function loadProject(id: number) {
  const [project] = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
  if (!project) return null;
  const assets = await db
    .select({
      id: projectAssets.id,
      kind: projectAssets.kind,
      filename: projectAssets.filename,
      mimeType: projectAssets.mimeType,
      size: projectAssets.size,
      caption: projectAssets.caption,
      sortOrder: projectAssets.sortOrder,
    })
    .from(projectAssets)
    .where(eq(projectAssets.projectId, id))
    .orderBy(asc(projectAssets.sortOrder), asc(projectAssets.id));
  return { ...project, assets };
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin())) return unauthorized();
  const { id } = await params;
  const data = await loadProject(rowId(id));
  if (!data) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(data);
}

function slugify(s: string): string {
  return (
    s
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "project"
  );
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin())) return unauthorized();
  const { id } = await params;
  const projectId = rowId(id);
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return Response.json({ error: "Invalid body" }, { status: 400 });

  const str = (k: string) => (typeof body[k] === "string" ? (body[k] as string) : undefined);
  // Generous limits: they stop a pasted novel or a broken client, not real writing.
  const long = Object.entries({ name: 160, slug: 120, year: 20, client: 160, role: 300, catLabel: 120, cats: 200, heroImageUrl: 2000, heroVideoUrl: 2000, previewUrl: 300, intro: 5000 }).find(([k, n]) => (str(k)?.length ?? 0) > n);
  if (long) return Response.json({ error: `${long[0]} is too long (max ${long[1]} characters)` }, { status: 400 });

  const update: Partial<typeof projects.$inferInsert> = { updatedAt: new Date() };

  if (str("name") !== undefined) update.name = str("name")!.trim() || "Untitled project";
  if (str("year") !== undefined) update.year = str("year")!.trim();
  if (str("client") !== undefined) update.client = str("client")!.trim();
  if (str("role") !== undefined) update.role = str("role")!.trim();
  if (str("catLabel") !== undefined) update.catLabel = str("catLabel")!.trim();
  if (str("cats") !== undefined) update.cats = str("cats")!.trim();
  if (str("heroImageUrl") !== undefined) {
    const url = str("heroImageUrl")!.trim();
    if (!isSafeUrl(url)) {
      return Response.json(
        { error: "Hero image URL must start with https:// (or be an uploaded file)." },
        { status: 400 }
      );
    }
    update.heroImageUrl = url;
  }
  if (str("heroVideoUrl") !== undefined) {
    const url = str("heroVideoUrl")!.trim();
    if (!isSafeUrl(url) || (url && !/\.(mp4|webm)(\?.*)?$/i.test(url))) {
      return Response.json(
        { error: "Hero video must be an .mp4 or .webm link starting with https:// or /" },
        { status: 400 }
      );
    }
    update.heroVideoUrl = url;
  }
  if (str("previewUrl") !== undefined) {
    const url = str("previewUrl")!.trim();
    if (url && !isPreviewUrl(url)) {
      return Response.json(
        { error: "App preview must be a page under /previews/, e.g. /previews/my-app/index.html" },
        { status: 400 }
      );
    }
    update.previewUrl = url;
  }
  if (str("previewDevice") !== undefined) {
    update.previewDevice = str("previewDevice") === "browser" ? "browser" : "phone";
  }
  if (str("intro") !== undefined) update.intro = str("intro")!;
  if (typeof body.featured === "boolean") update.featured = body.featured;
  if (typeof body.published === "boolean") update.published = body.published;

  if ((Array.isArray(body.sections) && (body.sections.length > 40 || JSON.stringify(body.sections).length > 200_000)) || (Array.isArray(body.links) && (body.links.length > 40 || JSON.stringify(body.links).length > 40_000))) {
    return Response.json({ error: "That is too much text for one project page." }, { status: 400 });
  }
  if (Array.isArray(body.sections)) {
    update.sections = (body.sections as ProjectSection[])
      .filter((s) => s && typeof s.heading === "string" && typeof s.body === "string")
      .map((s) => ({ heading: s.heading, body: s.body, bold: !!s.bold }));
  }
  if (Array.isArray(body.links)) {
    update.links = (body.links as ProjectLink[])
      .filter((l) => l && typeof l.label === "string" && typeof l.url === "string")
      .map((l) => ({ label: l.label.trim(), url: l.url.trim() }))
      .filter((l) => l.label || l.url);
    const bad = update.links.find((l) => !isSafeUrl(l.url, { allowMailto: true }));
    if (bad) {
      return Response.json(
        { error: `Link "${bad.label || bad.url}" must start with https://, http:// or mailto:` },
        { status: 400 }
      );
    }
  }

  if (str("slug") !== undefined) {
    const wanted = slugify(str("slug")!);
    const clash = await db
      .select({ id: projects.id })
      .from(projects)
      .where(and(eq(projects.slug, wanted), ne(projects.id, projectId)))
      .limit(1);
    if (clash.length > 0) {
      return Response.json({ error: `Slug "${wanted}" is already in use` }, { status: 409 });
    }
    update.slug = wanted;
  }

  const [row] = await db
    .update(projects)
    .set(update)
    .where(eq(projects.id, projectId))
    .returning();
  if (!row) return Response.json({ error: "Not found" }, { status: 404 });

  const data = await loadProject(projectId);
  return Response.json(data);
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin())) return unauthorized();
  const { id } = await params;
  await db.delete(projects).where(eq(projects.id, rowId(id)));
  return Response.json({ ok: true });
}
