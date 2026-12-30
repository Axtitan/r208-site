/* Public pages built from the database are kept by Vercel's CDN. After a minute the next visitor still gets the kept copy at
   once while a fresh one is made behind it, so nobody waits for the database. Browsers always ask again (max-age=0), so an
   edit in the admin panel shows up after about a minute and a refresh or two. */
export const PUBLIC_CACHE = "public, max-age=0, s-maxage=60, stale-while-revalidate=86400";
