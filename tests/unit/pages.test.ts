import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { SERVICES, SITE } from "../../src/site/content.ts";
import { SAMPLE_POST } from "../../src/site/sample.ts";
import { makeSite, type ProjectView } from "../../src/site/site.ts";

const data = (n: string) => JSON.parse(readFileSync(new URL(`../../src/site/${n}.json`, import.meta.url), "utf8"));
const projects: ProjectView[] = data("projects"), people = data("people");
const site = makeSite({ live: true, version: "test", people });

const pages: Record<string, string> = {
  "/": site.home(projects), "/services": site.services(), "/projects": site.projects(projects), "/about": site.about(), "/contact": site.contact(),
  "/privacy": site.privacy(), "/pathways-privacy": site["pathways-privacy"](), "/terms": site.terms(), "/status": site.status(), "/room": site.room(), "/journal": site.journal([SAMPLE_POST]),
  ["/journal/" + SAMPLE_POST.slug]: site.post(SAMPLE_POST),
};
for (const s of SERVICES) pages["/service-" + s.slug] = site.service(s.slug, projects)!;
projects.forEach((p, i) => (pages["/project-" + p.slug] = site.project(p, [], projects[(i + 1) % projects.length])));
const every = Object.entries({ ...pages, "/nowhere": site.missing(), "/error": site.note("Something went wrong", "Try again in a minute.") });

test("every page has one heading, a title, a description and a language", () => {
  for (const [at, html] of every) {
    assert.equal(html.match(/<h1[ >]/g)?.length, 1, at + " needs exactly one h1");
    assert.match(html, /<html lang="en"/, at);
    const title = html.match(/<title>(.*?)<\/title>/)![1], desc = html.match(/name="description" content="(.*?)"/)![1];
    assert.ok(title.length > 5 && title.length <= 80, `${at} title: ${title.length}`);
    assert.ok(desc.length > 15 && desc.length <= 175, `${at} description: ${desc.length}`);
  }
});

test("no address ends in .html, and every link on the site leads somewhere", () => {
  const known = new Set([...Object.keys(pages), "/llms.txt", "/sitemap.xml"]);
  for (const [at, html] of every)
    for (const [, href] of html.matchAll(/<a\b[^>]*?\shref="([^"]*)"/g)) {
      if (/^(https?:|mailto:|#)/.test(href)) continue;
      assert.doesNotMatch(href, /\.html/, `${at} links to ${href}`);
      const path = href.replace(/[?#].*$/, "") || "/";
      if (/^\/(try|open|api\/files)\//.test(path)) continue;
      assert.ok(known.has(path), `${at} links to ${href}, which is not a page`);
    }
});

test("search engines get one clean address per page and data they can read", () => {
  for (const [at, html] of Object.entries(pages)) {
    if (/content="noindex"/.test(html)) continue;
    assert.equal(html.match(/rel="canonical" href="(.*?)"/)![1], SITE + at);
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
    assert.ok(ld["@graph"].length, at);
    assert.doesNotMatch(JSON.stringify(ld), /\.html"/, at);
  }
  assert.match(pages["/status"] + site.missing(), /noindex/);
});

test("every picture has alternative text and every field has a label", () => {
  for (const [at, html] of every) {
    for (const [img] of html.matchAll(/<img\b[^>]*>/g)) assert.match(img, /\salt="/, `${at}: ${img.slice(0, 90)}`);
    for (const [tag, id] of html.matchAll(/<(?:input|textarea|select)\b[^>]*\sid="([^"]+)"[^>]*>/g)) assert.ok(html.includes(`for="${id}"`), `${at}: ${tag.slice(0, 90)}`);
    for (const [, attrs, text] of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)) assert.ok(/aria-label/.test(attrs) || text.replace(/<[^>]+>/g, "").trim(), `${at}: a button without a name`);
  }
});

test("pages have no inline scripts, so the security policy can refuse them", () => {
  for (const [at, html] of every) {
    for (const [, attrs] of html.matchAll(/<script\b([^>]*)>/g)) assert.ok(/src=|application\/(ld\+)?json/.test(attrs), `${at}: ${attrs}`);
    assert.doesNotMatch(html, /\son(click|load|error|submit)=/i, at);
  }
});

test("text from the admin panel can't become code", () => {
  const evil = '"><script>alert(1)</script>';
  const p = { ...projects[0], name: evil, intro: evil, client: evil, role: evil, heroImageUrl: "javascript:alert(1)", sections: [{ heading: evil, body: evil }], links: [{ label: evil, url: "javascript:alert(1)" }] } as ProjectView;
  const html = site.project(p, [{ id: 1, kind: "image", filename: evil, mimeType: "image/png", size: 1, caption: evil, url: "/api/files/1" }], p) + site.home([p]) + site.projects([p]);
  assert.doesNotMatch(html, /<script>alert/);
  assert.doesNotMatch(html, /(href|src)="javascript:/i);
});

test("the privacy page says what the site does", () => {
  assert.match(pages["/privacy"], /no analytics/);
  assert.match(makeSite({ live: true, version: "t", people, analytics: true }).privacy(), /Vercel Web Analytics/);
});

test("the Room names every script it starts with, so none is found late", () => {
  const seen = new Set<string>();
  const walk = (at: string) => {
    if (seen.has(at)) return;
    seen.add(at);
    if (at.includes("/vendor/")) return;
    const code = readFileSync(new URL("../../public/" + at, import.meta.url), "utf8");
    for (const m of code.matchAll(/^\s*import\s(?:[^;]*?from\s*)?'([^']+)'/gm)) walk(new URL(m[1], "http://x/" + at).pathname.slice(1));
  };
  walk("room/js/room-208.js");
  const page = readFileSync(new URL("../../public/room-3d.html", import.meta.url), "utf8");
  const named = new Set([...page.matchAll(/rel="modulepreload" href="([^"]+)"/g)].map((m) => m[1]));
  assert.ok(seen.size > 15, "the list of scripts could not be read");
  assert.deepEqual([...seen].filter((x) => !named.has(x)), [], "missing from room-3d.html");
  assert.deepEqual([...named].filter((x) => !seen.has(x)), [], "named in room-3d.html but not used");
});
