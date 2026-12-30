import { db } from "@/db";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

/* Asked by the status page and by the regular check in GitHub. A good answer is kept for half a minute, so asking often
   costs the database nothing. A bad one is never kept, and says no more than that something is wrong. */
export async function GET() {
  const time = new Date().toISOString();
  try {
    await Promise.race([db.execute(sql`select 1`), new Promise((_, no) => setTimeout(() => no(new Error("The database took too long")), 7000))]);
    return Response.json({ ok: true, database: true, time }, { headers: { "cache-control": "public, max-age=0, s-maxage=30" } });
  } catch (e) {
    console.error("[r208] Health check failed", e);
    return Response.json({ ok: false, database: false, time }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
