import { getContent, html } from "@/lib/pages";

export const dynamic = "force-dynamic";

export async function GET() {
  const { site, posts, ok } = await getContent();
  return html(site.journal(posts), { ok });
}
