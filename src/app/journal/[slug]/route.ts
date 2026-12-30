import { getContent, guard, html, notFound } from "@/lib/pages";
import { getPostBySlug } from "@/lib/site-data";
import { SAMPLE_POST } from "@/site/sample";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return guard(async () => {
    const { site, ok } = await getContent();
    // Without the database only the post the site was launched with can be shown.
    const post = ok ? await getPostBySlug(slug) : slug === SAMPLE_POST.slug ? SAMPLE_POST : null;
    return post ? html(site.post(post), { ok }) : notFound();
  });
}
