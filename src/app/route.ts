import { getContent, html } from "@/lib/pages";

export const dynamic = "force-dynamic";

export async function GET() {
  const { site, projects, ok } = await getContent();
  return html(site.home(projects), { ok });
}
