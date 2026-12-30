import { getContent } from "@/lib/pages";
import { PUBLIC_CACHE } from "@/lib/cache";

export const dynamic = "force-dynamic";

/* A plain-text guide to the site for AI assistants (https://llmstxt.org). */
export async function GET() {
  const { site, projects, posts, ok } = await getContent();
  return new Response(site.llms(projects, posts), {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": ok ? PUBLIC_CACHE : "no-store" },
  });
}
