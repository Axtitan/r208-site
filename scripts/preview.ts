/* Writes the site as plain files, so a preview can be shared without a server or a database:
     node scripts/preview.ts <folder>
   Projects, journal and services come from the sample content in src/site. The live site renders the same pages from the database. */
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { makeSite, type AssetView, type PostView, type ProjectView } from "../src/site/site.ts";
import { SERVICES } from "../src/site/content.ts";
import { SAMPLE_POST } from "../src/site/sample.ts";

const out = path.resolve(process.argv[2] || "preview"), root = path.resolve(import.meta.dirname, "..");
const read = (f: string) => JSON.parse(readFileSync(path.join(root, "src/site", f), "utf8"));
const people = read("people.json"), projects: ProjectView[] = read("projects.json"), posts: PostView[] = [SAMPLE_POST];
const SHOTS: Record<string, [string, string][]> = {
  "stealth-assist": [["stealth-assist-landing", "Landing page"], ["stealth-assist-settings", "Settings: provider, model and your own API key"]],
  "verdant-bloom": [["verdant-bloom-quiz", "The Plant Finder quiz"], ["verdant-bloom-home", "The homepage"]],
  pathways: [["pathways-today", "Today: a daily spark and three small steps"], ["pathways-goals", "Goals with checkpoints, and the Confidence Builder course"], ["pathways-journal", "The private journal, and a seven-day streak"], ["pathways-patches", "Patches to earn, and four themes in light and dark"]],
  feedbridge: [["feedbridge-launch", "Launch graphic"], ["feedbridge-telegram", "Bridging RSS to Telegram"]],
};
const site = makeSite({ live: false, version: "", people });
mkdirSync(out, { recursive: true });
cpSync(path.join(root, "public/site"), out, { recursive: true });
cpSync(path.join(root, "public/room"), path.join(out, "room"), { recursive: true });
cpSync(path.join(root, "public/room-3d.html"), path.join(out, "room-3d.html"));
const film = path.join(out, "film"), from = path.join(root, "public/assets/projects");
mkdirSync(film, { recursive: true });
for (const p of projects) if (p.heroVideoUrl) cpSync(path.join(root, "public", p.heroVideoUrl), path.join(film, path.basename(p.heroVideoUrl)));
for (const [n] of Object.values(SHOTS).flat()) cpSync(path.join(from, n + ".webp"), path.join(film, n + ".webp"));
/* opened straight from a folder, the 3D cannot read pictures: they come along inside a script */
const pics: Record<string, string> = {};
for (const n of ["stealth-assist", "verdant-bloom", "wallpaper-studio", "kozak", "feedbridge", "blood-donor", "pathways"]) pics[n] = "data:image/webp;base64," + readFileSync(path.join(root, "public/site/work/s", n + ".webp")).toString("base64");
writeFileSync(path.join(out, "work/pics.js"), "window.R208_PICS=" + JSON.stringify(pics) + "\n");

const files: Record<string, string> = {
  index: site.home(projects), services: site.services(), projects: site.projects(projects), about: site.about(), contact: site.contact(),
  privacy: site.privacy(), "pathways-privacy": site["pathways-privacy"](), terms: site.terms(), status: site.status(), room: site.room(), journal: site.journal(posts), "404": site.missing(),
};
for (const s of SERVICES) files["service-" + s.slug] = site.service(s.slug, projects) || "";
projects.forEach((p, i) => {
  const shots: AssetView[] = (SHOTS[p.slug] || []).map(([n, c], k) => ({ id: k, kind: "image", filename: n, mimeType: "image/webp", size: 0, caption: c, url: `film/${n}.webp` }));
  files["project-" + p.slug] = site.project(p, shots, projects[(i + 1) % projects.length]);
});
for (const p of posts) files["journal-" + p.slug] = site.post(p);
for (const [n, html] of Object.entries(files)) writeFileSync(path.join(out, n + ".html"), html);
console.log(Object.keys(files).length, "pages in", out);
