import { getContent, guard, html } from "@/lib/pages";

export const dynamic = "force-dynamic";

export async function GET() {
  return guard(async () => {
    const { site, projects, ok } = await getContent();
    return html(site.home(projects), { ok });
  });
}
