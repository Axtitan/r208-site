import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const globalForDb = globalThis as typeof globalThis & {
  __r208Pool?: Pool;
  __r208Db?: ReturnType<typeof drizzle>;
};

/* The pool is created lazily on FIRST QUERY, not at import time.
   `next build` imports every route module while collecting page data —
   throwing here at import time makes the whole build fail, which is what
   happened on Vercel. With lazy init the build passes, and any actual
   query without DATABASE_URL still fails with a clear error at runtime. */
function getPool(): Pool {
  if (!globalForDb.__r208Pool) {
    // Test copies of the site (Vercel previews) never touch the live database. Without a database of their own they show
    // the saved content and their contact form only says that it is unavailable.
    const staging = process.env.VERCEL_ENV === "preview";
    const databaseUrl = staging ? process.env.STAGING_DATABASE_URL : process.env.DATABASE_URL;
    if (!databaseUrl && staging) throw new Error("This is a test copy without a database (STAGING_DATABASE_URL is not set).");
    if (!databaseUrl) {
      throw new Error(
        "DATABASE_URL is required — set it in .env locally, or in Vercel → Settings → Environment Variables for production."
      );
    }
    const pool = new Pool({
      connectionString: databaseUrl,
      max: 5, // several copies of the site can run at once; Neon's pooler shares the rest
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 6_000,
      query_timeout: 20_000,
    });
    // Neon closes idle connections when it sleeps. Without a listener that would crash the process.
    pool.on("error", (e) => console.error("[r208] A database connection was dropped:", e.message));
    globalForDb.__r208Pool = pool;
  }
  return globalForDb.__r208Pool;
}

function getDb(): ReturnType<typeof drizzle> {
  if (!globalForDb.__r208Db) {
    globalForDb.__r208Db = drizzle(getPool());
  }
  return globalForDb.__r208Db;
}

function lazy<T extends object>(get: () => T): T {
  return new Proxy({} as T, {
    get(_t, prop) {
      const real = get() as Record<PropertyKey, unknown>;
      const value = real[prop];
      return typeof value === "function" ? value.bind(real) : value;
    },
  });
}

export const pool = lazy(getPool);
export const db = lazy(getDb);
