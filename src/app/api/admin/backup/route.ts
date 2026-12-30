import { db } from "@/db";
import { enquiries, posts, projectAssets, projects, services, testimonials } from "@/db/schema";
import { isAdmin, unauthorized } from "@/lib/auth";
import { asc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/* Everything the admin panel holds as one JSON file: the content, the messages and the uploaded files (as base64).
   Sign-ins and rate limits are left out. It is sent piece by piece, so its size doesn't matter. */
export async function GET() {
  if (!(await isAdmin())) return unauthorized();

  async function* parts() {
    yield `{"site":"r208tech.com","made":${JSON.stringify(new Date().toISOString())}`;
    for (const [name, table] of Object.entries({ projects, services, testimonials, posts, enquiries })) {
      yield `,\n"${name}":${JSON.stringify(await db.select().from(table).orderBy(asc(table.id)))}`;
    }
    yield ',\n"files":[';
    const files = await db.select({ id: projectAssets.id }).from(projectAssets).orderBy(asc(projectAssets.id));
    for (const [i, { id }] of files.entries()) {
      const [file] = await db.select().from(projectAssets).where(eq(projectAssets.id, id)).limit(1);
      if (file) yield `${i ? "," : ""}\n${JSON.stringify({ ...file, data: Buffer.from(file.data).toString("base64") })}`;
    }
    // The last thing written: a file without it was cut short.
    yield '],\n"complete":true}\n';
  }

  const source = parts();
  const utf8 = new TextEncoder();
  const body = new ReadableStream({
    async pull(c) {
      try {
        const { value, done } = await source.next();
        if (done) c.close();
        else c.enqueue(utf8.encode(value));
      } catch (e) {
        console.error("[r208] The backup stopped", e);
        c.error(e);
      }
    },
  });
  return new Response(body, {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="r208-backup-${new Date().toISOString().slice(0, 10)}.json"`,
      "cache-control": "private, no-store",
    },
  });
}
