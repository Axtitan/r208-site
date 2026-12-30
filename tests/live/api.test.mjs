/* Talks to a running copy of the site: who may do what, what is refused, and what is kept.
   It writes to the database, so it only runs against this computer.
   BASE_URL (default http://localhost:3000) and ADMIN_PASSWORD must match the running copy. */
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { before, test } from "node:test";

const BASE = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
assert.match(new URL(BASE).hostname, /^(localhost|127\.0\.0\.1)$/, "These tests write to the database. Point BASE_URL at a copy on this computer.");
const PASSWORD = process.env.ADMIN_PASSWORD || "";
const ORIGIN = new URL(BASE).origin;

/* every group of requests comes from an address of its own, so the limits of one test don't reach another */
let last = 0;
const newIp = () => `203.0.113.${++last}`;
const call = (at, { method = "GET", body, cookie, ip = "203.0.113.250", origin = ORIGIN, headers = {} } = {}) =>
  fetch(BASE + at, {
    method, redirect: "manual",
    headers: { "x-forwarded-for": ip, ...(method === "GET" ? {} : { origin }), ...(cookie ? { cookie } : {}), ...(body && !(body instanceof FormData) && !(body instanceof URLSearchParams) ? { "content-type": "application/json" } : {}), ...headers },
    body: body instanceof FormData || body instanceof URLSearchParams || typeof body === "string" ? body : body && JSON.stringify(body),
  });
const signIn = async (ip = newIp()) => {
  const r = await call("/api/admin/login", { method: "POST", body: { password: PASSWORD }, ip });
  assert.equal(r.status, 200, "sign-in failed: " + (await r.clone().text()));
  return r.headers.getSetCookie()[0];
};
let admin = "";
before(async () => {
  await call("/"); // fills an empty database
  admin = (await signIn()).split(";")[0];
});
const message = (over = {}) => ({ name: "Test Person", email: "test@example.com", message: "Hello " + Math.random(), ...over });

/* the list is read from the code, so an endpoint that is added later is tested without anybody thinking of it */
const endpoints = () => {
  const out = [], walk = (dir, at) => {
    for (const f of readdirSync(dir)) {
      const p = path.join(dir, f);
      if (statSync(p).isDirectory()) walk(p, `${at}/${f.startsWith("[") ? "1" : f}`);
      else if (f === "route.ts") for (const m of ["GET", "POST", "PUT", "PATCH", "DELETE"]) if (new RegExp(`export (async function|const) ${m}\\b|export const \\{[^}]*\\b${m}\\b`).test(readFileSync(p, "utf8"))) out.push([m, at]);
    }
  };
  walk(path.resolve(import.meta.dirname, "../../src/app/api/admin"), "/api/admin");
  return out.filter(([, at]) => !/\/(login|logout)$/.test(at));
};

test("every admin endpoint refuses strangers and made-up sessions", async () => {
  const list = endpoints();
  assert.ok(list.length >= 20, "found only " + list.length);
  for (const [method, at] of list)
    for (const cookie of [undefined, "__Host-r208_admin=made-up", admin.split("=")[0] + "=' or 1=1 --"]) {
      const r = await call(at, { method, cookie, body: method === "GET" ? undefined : {} });
      assert.equal(r.status, 401, `${method} ${at}`);
    }
});

test("another website can't act for a signed-in admin", async () => {
  for (const origin of ["https://evil.example", "null"]) {
    const r = await call("/api/admin/projects", { method: "POST", cookie: admin, origin, body: { name: "x" } });
    assert.equal(r.status, 403);
  }
  assert.equal((await call("/api/contact", { method: "POST", origin: "https://evil.example", body: message() })).status, 403);
});

test("the sign-in cookie is locked down", async () => {
  const set = await signIn();
  for (const flag of [/^__Host-/, /HttpOnly/i, /Secure/i, /SameSite=lax/i, /Path=\//i]) assert.match(set, flag);
});

test("signing out ends the session on the server too", async () => {
  const mine = (await signIn()).split(";")[0];
  assert.equal((await call("/api/admin/projects", { cookie: mine })).status, 200);
  assert.equal((await call("/api/admin/logout", { method: "POST", cookie: mine, body: {} })).status, 200);
  assert.equal((await call("/api/admin/projects", { cookie: mine })).status, 401);
});

test("password guessing is stopped after five tries", async () => {
  const ip = newIp(), codes = [];
  for (let i = 0; i < 7; i++) codes.push((await call("/api/admin/login", { method: "POST", ip, body: { password: "wrong " + i } })).status);
  assert.deepEqual(codes, [401, 401, 401, 401, 401, 429, 429]);
  assert.equal((await call("/api/admin/login", { method: "POST", ip, body: { password: PASSWORD } })).status, 429, "the right password must wait as well");
});

test("made-up numbers in an address find nothing", async () => {
  for (const id of ["0", "abc", "-1", "1%20or%201=1", "99999999", "1e9999"])
    for (const at of [`/api/admin/projects/${id}`, `/api/admin/posts/${id}`, `/api/files/${id}`]) assert.equal((await call(at, { cookie: admin })).status, 404, at);
});

test("a message is kept once, however often it is sent", async () => {
  const ip = newIp(), body = message({ name: "Adébáyọ̀ Ọláwálé 李 👍", message: "Robert'); DROP TABLE enquiries;-- " + Math.random() });
  const answers = await Promise.all([1, 2, 3].map(() => call("/api/contact", { method: "POST", ip, body })));
  assert.deepEqual(answers.map((r) => r.status), [200, 200, 200]);
  const { rows, unread } = await (await call("/api/admin/enquiries", { cookie: admin })).json();
  const same = rows.filter((r) => r.message === body.message);
  assert.equal(same.length, 1);
  assert.equal(same[0].name, body.name.normalize("NFC"));
  assert.ok(unread >= 1);
});

test("bad messages are refused and robots are fooled", async () => {
  const ip = newIp();
  for (const over of [{ name: "" }, { email: "nope" }, { message: "   " }, { email: { a: 1 } }]) assert.equal((await call("/api/contact", { method: "POST", ip, body: message(over) })).status, 400);
  for (const body of ["not json", "[]", "null", "{" + "x".repeat(70_000)]) assert.equal((await call("/api/contact", { method: "POST", ip, body })).status, 400);
  const trap = message({ website: "http://spam.example" });
  assert.equal((await call("/api/contact", { method: "POST", ip, body: trap })).status, 200);
  const { rows } = await (await call("/api/admin/enquiries", { cookie: admin })).json();
  assert.ok(!rows.some((r) => r.message === trap.message));
});

test("one connection can send five messages an hour", async () => {
  const ip = newIp(), codes = [];
  for (let i = 0; i < 6; i++) codes.push((await call("/api/contact", { method: "POST", ip, body: message() })).status);
  assert.deepEqual(codes, [200, 200, 200, 200, 200, 429]);
});

test("the form works without JavaScript and answers with a page", async () => {
  const form = new URLSearchParams([["service", "Web"], ["service", "Copywriting"], ...Object.entries(message())]);
  const r = await call("/api/contact", { method: "POST", ip: newIp(), body: form });
  assert.equal(r.status, 200);
  assert.match(r.headers.get("content-type"), /text\/html/);
  assert.match(await r.text(), /Message sent/);
  const { rows } = await (await call("/api/admin/enquiries", { cookie: admin })).json();
  assert.equal(rows.find((x) => x.message === form.get("message")).service, "Web, Copywriting");
});

test("messages come 30 at a time without gaps or repeats", async () => {
  for (let i = 0; i < 7; i++) {
    const ip = newIp();
    for (let k = 0; k < 5; k++) await call("/api/contact", { method: "POST", ip, body: message() });
  }
  const first = await (await call("/api/admin/enquiries", { cookie: admin })).json();
  assert.equal(first.rows.length, 30);
  assert.equal(first.more, true);
  const next = await (await call(`/api/admin/enquiries?before=${first.rows[29].id}`, { cookie: admin })).json();
  const ids = [...first.rows, ...next.rows].map((r) => r.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(ids, [...ids].sort((a, b) => b - a));
});

test("a project: made, filled in, hidden as a draft, published, deleted", async () => {
  const j = (r) => r.json(), as = (method, at, body) => call(at, { method, cookie: admin, body });
  const made = await j(await as("POST", "/api/admin/projects", { name: "Tést <b>Project</b>" }));
  const at = `/api/admin/projects/${made.id}`, page = "/project-" + made.slug;
  assert.equal((await call(page)).status, 404, "a draft must not be public");

  const upload = (name, bytes, kind = "image") => { const f = new FormData(); f.append("file", new Blob([bytes]), name); f.append("kind", kind); return as("POST", at + "/assets", f); };
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
  assert.equal((await upload("evil.png", "<svg onload=alert(1)>")).status, 415);
  assert.equal((await upload("evil.jpg", "<!doctype html><script>1</script>")).status, 415);
  assert.equal((await upload("big.png", Buffer.concat([png, Buffer.alloc(4 * 1024 * 1024 + 1)]))).status, 413);
  const file = await j(await upload("dot.png", png));
  assert.equal((await call(file.url)).status, 404, "a draft's picture must not be public");
  assert.equal((await call(file.url, { cookie: admin })).status, 200);

  for (const bad of [{ previewUrl: "https://evil.example" }, { heroImageUrl: "javascript:alert(1)" }, { links: [{ label: "x", url: "javascript:alert(1)" }] }, { intro: "x".repeat(5001) }]) assert.equal((await as("PUT", at, bad)).status, 400, JSON.stringify(bad).slice(0, 60));
  assert.equal((await as("PUT", at, { published: true, intro: "<img src=x onerror=alert(1)>" })).status, 200);
  const html = await (await call(page)).text();
  assert.match(html, /T.st &lt;b&gt;Project/);
  assert.doesNotMatch(html, /<img src=x/);
  const shown = await call(file.url);
  assert.equal(shown.headers.get("content-type"), "image/png");
  assert.match(shown.headers.get("content-security-policy"), /sandbox/);

  const order = (await j(await as("GET", "/api/admin/projects"))).map((p) => p.id);
  assert.equal((await as("PATCH", "/api/admin/projects", { ids: [...order].reverse() })).status, 200);
  assert.deepEqual((await j(await as("GET", "/api/admin/projects"))).map((p) => p.id), [...order].reverse());
  await as("PATCH", "/api/admin/projects", { ids: order });
  assert.equal((await as("PATCH", "/api/admin/projects", { ids: [1, 1] })).status, 400);

  assert.equal((await as("DELETE", at)).status, 200);
  assert.equal((await call(page)).status, 404);
  assert.equal((await as("GET", at)).status, 404);
});

test("the backup holds everything except sign-ins", async () => {
  const r = await call("/api/admin/backup", { cookie: admin }), text = await r.text(), all = JSON.parse(text);
  assert.match(r.headers.get("content-disposition"), /r208-backup-\d{4}-\d\d-\d\d\.json/);
  assert.match(r.headers.get("cache-control"), /no-store/);
  assert.equal(all.complete, true);
  for (const k of ["projects", "services", "testimonials", "posts", "enquiries", "files"]) assert.ok(Array.isArray(all[k]), k);
  assert.ok(all.projects.length && all.enquiries.length);
  assert.doesNotMatch(text, /admin_sessions|adminSessions/);
  assert.ok(!text.includes(PASSWORD));
});

test("every page in the sitemap opens, and old addresses lead to the new ones", async () => {
  const urls = [...(await (await call("/sitemap.xml")).text()).matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  assert.ok(urls.length > 15);
  for (const at of urls) {
    assert.doesNotMatch(at, /\.html/);
    const r = await call(at);
    assert.equal(r.status, 200, at);
    assert.match(r.headers.get("cache-control"), /s-maxage/, at);
  }
  const moved = { "/index.html": "/", "/room.html": "/room", "/room-208.html": "/room", "/services.html": "/services", "/home": "/", "/service-copywriting.html": "/service-copywriting", "/project-blood-donor-app.html": "/project-blood-donor-app", "/p/blood-donor-app": "/project-blood-donor-app" };
  for (const [from, to] of Object.entries(moved)) {
    const r = await call(from);
    assert.equal(r.status, 308, from);
    assert.equal(new URL(r.headers.get("location"), BASE).pathname, to, from);
  }
});

test("a wrong address gets the 404 page", async () => {
  for (const at of ["/nowhere", "/service-nothing", "/project-nothing", "/journal/nothing", "/a/b/c"]) {
    const r = await call(at);
    assert.equal(r.status, 404, at);
    assert.match(await r.text(), /Page not found/, at);
  }
  // Robots looking for files get two words instead of a page.
  const robot = await call("/wp-login.php");
  assert.equal(robot.status, 404);
  assert.ok((await robot.text()).length < 100);
});

test("pages carry their security headers", async () => {
  const h = (await call("/")).headers;
  assert.match(h.get("content-security-policy"), /script-src 'self'(;|$)/);
  assert.match(h.get("strict-transport-security"), /max-age=\d{8}/);
  assert.equal(h.get("x-content-type-options"), "nosniff");
  assert.equal(h.get("x-frame-options"), "DENY");
  assert.equal(h.get("x-powered-by"), null);
  assert.equal((await call("/try/blood-donor")).headers.get("x-frame-options"), "SAMEORIGIN");
  assert.equal((await call("/try/blood-donor")).status, 200);
  assert.match((await call("/admin")).headers.get("x-robots-tag"), /noindex/);
});

test("the site says how it is doing", async () => {
  const r = await call("/api/health");
  assert.equal(r.status, 200);
  assert.equal((await r.json()).ok, true);
  assert.match(await (await call("/.well-known/security.txt")).text(), /^Contact: mailto:/m);
  assert.match(await (await call("/llms.txt")).text(), /^# R208/);
});
