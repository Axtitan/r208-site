/* A quick look at a running site, live or not: does every page answer, is the database there, are the old addresses and the
   safety settings still right. Only reads.   BASE_URL=https://www.r208tech.com node tests/live/smoke.mjs */
const BASE = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const get = async (at, tries = 3) => {
  for (let i = 1; ; i++) {
    try { const r = await fetch(BASE + at, { redirect: "manual", signal: AbortSignal.timeout(20000) }); if (r.status < 500 || i === tries) return r; }
    catch (e) { if (i === tries) throw e; }
    await new Promise((r) => setTimeout(r, 4000 * i)); // a sleeping database or one lost request is not an alarm
  }
};
const wrong = [], check = (ok, text) => { if (!ok) wrong.push(text); };
const look = (what, run) => run().catch((e) => wrong.push(`${what}: ${e.message}`));

const map = await (await get("/sitemap.xml")).text();
const pages = [...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
check(pages.length > 15, `the sitemap has only ${pages.length} pages`);
await Promise.all([
  ...pages.map((at) => look(at, async () => {
    const r = await get(at), html = await r.text();
    check(r.status === 200, `${at} answers ${r.status}`);
    check(/<h1/.test(html) && /<title>[^<]{5,}/.test(html), `${at} has no heading or title`);
    if (at === "/") {
      check(/script-src 'self'/.test(r.headers.get("content-security-policy") || ""), "the content security policy is missing");
      check(r.headers.get("x-content-type-options") === "nosniff", "the nosniff header is missing");
      await Promise.all([...new Set([...html.matchAll(/(?:src|href)="(\/site\/[^"]+\.(?:js|css)[^"]*)"/g)].map((m) => m[1]))].map((f) => look(f, async () => { const x = await get(f); check(x.status === 200, `${f} answers ${x.status}`); })));
    }
  })),
  look("health", async () => { const j = await (await get("/api/health")).json(); check(j.ok && j.database, "the database does not answer"); }),
  look("404", async () => { const r = await get("/this-page-does-not-exist"); check(r.status === 404, `a missing page answers ${r.status}, not 404`); }),
  look("old addresses", async () => { const r = await get("/services.html"); check([301, 308].includes(r.status) && /\/services$/.test(r.headers.get("location") || ""), "/services.html no longer leads to /services"); }),
  look("admin", async () => { const r = await get("/api/admin/enquiries"); check(r.status === 401, `the enquiries answer ${r.status} without signing in`); }),
  look("robots", async () => { const t = await (await get("/robots.txt")).text(); check(/Sitemap:/i.test(t), "robots.txt does not name the sitemap"); }),
]);
console.log(wrong.length ? "✖ " + wrong.join("\n✖ ") : `✔ ${pages.length} pages and the health, security and address checks are fine`);
process.exit(wrong.length ? 1 : 0);
