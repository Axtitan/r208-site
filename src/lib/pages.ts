import { cache } from "react";
import people from "@/site/people.json";
import sampleProjects from "@/site/projects.json";
import { SAMPLE_POST } from "@/site/sample";
import { makeSite, type ListedPost, type ProjectView, type QuoteView, type ServiceRow } from "@/site/site";
import type { Person } from "@/site/content";
import { getPublishedPosts, getPublishedProjects, getServices, getTestimonials } from "@/lib/site-data";
import { PUBLIC_CACHE } from "@/lib/cache";

/* The version changes with every deployment, so browsers never mix an old script with a new page. */
const VERSION = (process.env.VERCEL_GIT_COMMIT_SHA || "dev").slice(0, 8);
const make = (rows: ServiceRow[]) => makeSite({ live: true, version: VERSION, people: people as Person[], rows, analytics: process.env.SITE_ANALYTICS === "1" });

export type Content = { site: ReturnType<typeof makeSite>; projects: ProjectView[]; services: ServiceRow[]; quotes: QuoteView[]; posts: ListedPost[]; ok: boolean };

/* What the admin panel holds. If the database can't be reached the pages still open, with the projects and the post the
   site was launched with; those copies are never cached. */
export const getContent = cache(async (): Promise<Content> => {
  try {
    const [projects, services, quotes, posts] = await Promise.race([
      Promise.all([getPublishedProjects(), getServices(), getTestimonials(), getPublishedPosts()]),
      // A visitor should not stare at a blank page because the database is slow.
      new Promise<never>((_, no) => setTimeout(() => no(new Error("The database took too long")), 7000)),
    ]);
    return { site: make(services), projects, services, quotes, posts, ok: true };
  } catch (e) {
    console.error("[r208] Database unreachable, showing the saved content", e);
    return { site: make([]), projects: sampleProjects as ProjectView[], services: [], quotes: [], posts: [SAMPLE_POST], ok: false };
  }
});

export function html(body: string, { ok = true, status = 200 } = {}): Response {
  return new Response(body, {
    status,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": ok && status === 200 ? PUBLIC_CACHE : "no-store" },
  });
}
/* Runs a page. If it breaks, the visitor gets a page in the site's own design and the reason goes to the log. */
export async function guard(page: () => Promise<Response>): Promise<Response> {
  try {
    return await page();
  } catch (e) {
    console.error("[r208] A page failed", e);
    return html(make([]).note("Something went wrong", "The problem is on our side. Try again in a minute, or email us and we will help."), { status: 500 });
  }
}
export const notFound = async () => html((await getContent()).site.missing(), { status: 404 });
