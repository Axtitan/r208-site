import { db } from "@/db";
import { enquiries } from "@/db/schema";
import { isAdmin, unauthorized } from "@/lib/auth";
import { rowId } from "@/lib/ids";
import { desc, eq, lt, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

const PAGE = 30;

/* The newest messages first, 30 at a time. ?before=<id> continues below the last one shown, so a message that arrives
   in between never shifts the list. */
export async function GET(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const before = rowId(new URL(req.url).searchParams.get("before") || "");
  const rows = await db
    .select({
      id: enquiries.id,
      name: enquiries.name,
      email: enquiries.email,
      company: enquiries.company,
      service: enquiries.service,
      budget: enquiries.budget,
      message: enquiries.message,
      read: enquiries.read,
      createdAt: enquiries.createdAt,
    })
    .from(enquiries)
    .where(before ? lt(enquiries.id, before) : undefined)
    .orderBy(desc(enquiries.id))
    .limit(PAGE + 1);
  const [{ unread }] = await db.select({ unread: sql<number>`count(*)::int` }).from(enquiries).where(eq(enquiries.read, false));
  return Response.json({ rows: rows.slice(0, PAGE), more: rows.length > PAGE, unread }, { headers: { "cache-control": "no-store" } });
}
