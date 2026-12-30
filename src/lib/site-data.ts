import { db } from "@/db";
import { posts, projects, services, testimonials, type Post, type Project, type ProjectSection, type ProjectLink, type Service, type Testimonial } from "@/db/schema";
import { asc, desc, eq, getTableColumns, sql } from "drizzle-orm";
import sampleProjects from "@/site/projects.json";
import { SERVICES } from "@/site/content";
import { SAMPLE_POST } from "@/site/sample";

/* What a new, empty database starts with: the words and projects the site was launched with. */
const SEED_SERVICES = SERVICES.map((s, i) => ({ slug: s.slug, num: String(i + 1).padStart(2, "0"), name: s.name, tags: s.items.map(([a]) => a).join(" / "), lede: s.lede, cat: s.cat }));
const SEED_PROJECTS = sampleProjects as (Omit<typeof sampleProjects[number], "sections" | "links"> & { sections: ProjectSection[]; links: ProjectLink[] })[];
const SEED_POSTS = [SAMPLE_POST];

let seeded = false;

async function countRows(table: any): Promise<number> {
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(table);
  return count;
}

/* Seeds every empty table once. Runs lazily on first site load, so a fresh
   database becomes a working site without a separate import step. */
export async function ensureSeeded(): Promise<void> {
  if (seeded) return;
  try {
    if ((await countRows(projects)) === 0) {
      let order = 0;
      for (const p of SEED_PROJECTS) {
        await db.insert(projects).values({ ...p, sortOrder: order++ }).onConflictDoNothing();
      }
    }
    if ((await countRows(services)) === 0) {
      let order = 0;
      for (const s of SEED_SERVICES) {
        await db.insert(services).values({ ...s, sortOrder: order++ }).onConflictDoNothing();
      }
    }
    if ((await countRows(posts)) === 0) {
      for (const p of SEED_POSTS) {
        await db.insert(posts).values(p).onConflictDoNothing();
      }
    }
    seeded = true;
  } catch (e) {
    console.error(
      "[r208] Seeding failed — has the database been migrated? Run: npm run db:migrate",
      e
    );
  }
}

export async function getPublishedProjects(): Promise<Project[]> {
  await ensureSeeded();
  return db
    .select()
    .from(projects)
    .where(eq(projects.published, true))
    .orderBy(asc(projects.sortOrder), asc(projects.id));
}

export async function getServices(): Promise<Service[]> {
  await ensureSeeded();
  return db
    .select()
    .from(services)
    .where(eq(services.published, true))
    .orderBy(asc(services.sortOrder), asc(services.id));
}

export async function getTestimonials(): Promise<Testimonial[]> {
  await ensureSeeded();
  return db
    .select()
    .from(testimonials)
    .where(eq(testimonials.published, true))
    .orderBy(asc(testimonials.sortOrder), asc(testimonials.id));
}

/* The list of posts, without their text: that is only read for the post somebody opens. */
export async function getPublishedPosts(): Promise<Omit<Post, "body">[]> {
  await ensureSeeded();
  const { body: _body, ...listed } = getTableColumns(posts);
  return db
    .select(listed)
    .from(posts)
    .where(eq(posts.published, true))
    .orderBy(desc(posts.publishedAt), desc(posts.id))
    .limit(200);
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  await ensureSeeded();
  const [row] = await db
    .select()
    .from(posts)
    .where(eq(posts.slug, slug))
    .limit(1);
  return row && row.published ? row : null;
}
