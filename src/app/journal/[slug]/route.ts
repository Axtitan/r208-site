import { getContent, html, notFound } from "@/lib/pages";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { site, posts, ok } = await getContent();
  const post = posts.find((p) => p.slug === slug);
  return post ? html(site.post(post), { ok }) : notFound();
}
