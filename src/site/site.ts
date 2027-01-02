/* Every public page of the site, as HTML. Used in two places: the route handlers (the live site, fed by the database)
   and scripts/preview.ts (the same pages as plain files, to share a preview). Nothing in here touches the database. */
import {
  ABOUT_FAQ, BUDGETS, EXAMPLE_QUOTES, HOME, MAIL, RULES, SERVICES, SERVICES_FAQ, SITE, STEPS, OLD_NAMES, UNEDITED,
  type Faq, type Person, type ServiceCopy,
} from "./content.ts";
import { SOUND, SUN, SYMBOLS } from "./marks.ts";
import { PATHWAYS_POLICY } from "./policies.ts";

/* ---------- what the pages are fed ---------- */
export type ProjectView = {
  slug: string; name: string; cats: string; catLabel: string; year: string; client: string; role: string;
  heroImageUrl: string; heroVideoUrl: string; previewUrl: string; previewDevice: string; intro: string;
  sections: { heading: string; body: string; bold?: boolean }[];
  links: { label: string; url: string }[];
  featured: boolean; updatedAt?: Date | string;
};
export type AssetView = { id: number; kind: string; filename: string; mimeType: string; size: number; caption: string; url?: string };
export type ServiceRow = { slug: string; name: string; tags: string; lede: string; cat: string };
export type QuoteView = { quote: string; name: string; role: string };
/* a post in a list, without its text */
export type ListedPost = Omit<PostView, "body">;
export type PostView = {
  slug: string; title: string; excerpt: string; body: string; coverUrl: string; tags: string;
  publishedAt: Date | string | null; updatedAt?: Date | string | null; seoTitle: string; seoDescription: string;
};
export type Options = {
  /* true: root-relative addresses on the real domain. false: plain files next to each other */
  live: boolean;
  /** visits are counted with Vercel Web Analytics; the privacy page says so */
  analytics?: boolean;
  /* changes with every release, so browsers fetch new code at once */
  version: string;
  people: Person[];
  /* the services as they are in the admin panel */
  rows?: ServiceRow[];
};
type Page = {
  name: string; title: string; desc: string; body: string;
  ld?: object[]; image?: string; type?: string; noindex?: boolean; scripts?: "home"; crumbs?: [string, string][];
};

/* ---------- small helpers ---------- */
export const esc = (s: unknown) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/* Only web links, email links and same-site paths may become an href or src. Blocks javascript:, data: and friends. */
export function isSafeUrl(u: string, opts: { allowMailto?: boolean } = {}): boolean {
  const s = (u || "").trim();
  if (!s) return true;
  if (/^\/(?![/\\])/.test(s)) return true;
  return opts.allowMailto ? /^(https?:\/\/|mailto:)/i.test(s) : /^https?:\/\//i.test(s);
}
/* App previews may only point at our own static builds under /previews/. */
export function isPreviewUrl(u: string): boolean {
  const s = (u || "").trim();
  return /^\/previews\/[a-z0-9-]+\/[A-Za-z0-9._\/-]*$/.test(s) && !s.includes("..");
}
const safeHref = (u: string) => (isSafeUrl(u, { allowMailto: true }) ? u.trim() : "#");
const safeSrc = (u: string) => (isSafeUrl(u) ? (u || "").trim() : "");
/* "<" is escaped so no value can end the script block early */
const json = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c");
const clip = (s: string, n = 158) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(" ", n - 1)).replace(/[\s,;:.]+$/, "") + "…");
const iso = (d: Date | string | null | undefined) => (d ? new Date(d).toISOString() : undefined);
const day = (d: Date | string | null) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : "";
const size = (b: number) => (b < 1024 * 1024 ? Math.max(1, Math.round(b / 1024)) + " KB" : (b / 1024 / 1024).toFixed(1) + " MB");

/* The covers in the site's own colours. A cover changed in the admin panel is shown as it is. */
const COVERS: Record<string, string> = {
  "/assets/projects/stealth-assist-cover.webp": "stealth-assist",
  "/assets/projects/verdant-bloom-cover.webp": "verdant-bloom",
  "/assets/projects/wallpaper-studio-cover.webp": "wallpaper-studio",
  "/assets/projects/kozak-roofing-cover.webp": "kozak",
  "/assets/projects/feedbridge-cover.webp": "feedbridge",
  "/assets/projects/pathways-cover.webp": "pathways",
  "/assets/projects/blood-donor-cover.webp": "blood-donor",
  "/assets/projects/blood-donor-cover-2.webp": "blood-donor",
};
/* The home page's key has eight parts; this is the order its services sit in. */
const PART_OF = Object.fromEntries(SERVICES.map((s, i) => [s.slug, i]));
/* Work that belongs with a service although its filter in the database says something else. */
const ALSO: Record<string, string[]> = { uiux: ["verdant-bloom", "kozak-aluminum-roofing"] };
const FONT = "https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&family=Unbounded:wght@300;400;500;700;800&display=swap";
const LINE_ROLES: Record<string, string> = {
  "Terence Bentem": "Founder, web designer and developer", "Agyo Michael": "Mobile app developer", "Favour Wright Dickson": "Product and web designer",
  "Joseph “Kotan” Tanko": "3D artist, producer and developer", "Joshua Onu": "Full-stack developer", "Okereke Vincent Princewill": "Back-end developer and digital artist",
  "Gbolahan Adeola": "Penetration tester", "Dewan Rotshak": "Brand designer", "Ebunrere Adebanjo": "Full-stack developer and sales", "Terdoo George": "Mechatronics and design engineer",
};
/* the parts of the key on the services page: how far down each one sits */
const TOPS = [-40, 22, 92, 166, 236, 300, 352, 428];
const ORG = SITE + "/#organization";

export function makeSite({ live, version, people, rows = [], analytics = false }: Options) {
  /* The eight main services, with whatever was changed in the admin panel. They are always there: each is a part of the key. */
  const list: ServiceCopy[] = SERVICES.map((s) => {
    const r = rows.find((x) => x.slug === s.slug), name = r?.name.trim(), lede = r?.lede.trim();
    return {
      ...s,
      ...(name && !OLD_NAMES.includes(name) ? { name } : {}),
      ...(lede && lede !== s.lede && !UNEDITED.includes(lede) ? { lede, short: clip(lede, 90) } : {}),
    };
  });
  /* services added in the admin panel: no part of the key and no written page of their own yet */
  const more = rows.filter((r) => !SERVICES.some((s) => s.slug === r.slug));
  const NEWEST = [...list].reverse();
  const at = live ? "/site/" : "";
  const v = live ? `?v=${version}` : "";
  /* the address of a page by its name, and of one of the site's own files */
  const to = (name: string) => {
    if (!live) return (name === "home" ? "index" : name.replace("/", "-")) + ".html";
    if (name === "home") return "/";
    return "/" + name;
  };
  const full = (name: string) => SITE + "/" + (name === "home" ? "" : name);
  const file = (u: string) => (live || !u.startsWith("/") ? u : /^\/(assets\/projects|previews)\//.test(u) ? u.replace(/^\/assets\/projects\//, "film/").replace(/^\/previews\//, SITE + "/previews/") : u.slice(1));
  const cover = (p: { heroImageUrl: string }, small = false) => {
    const own = COVERS[(p.heroImageUrl || "").trim()];
    return own ? `${at}work/${small ? "s/" : ""}${own}.webp` : safeSrc(p.heroImageUrl);
  };

  /* ---------- pieces ---------- */
  const logo = (c = "logo") =>
    `<svg class="${c}" viewBox="0 0 442 110" role="img" aria-label="R208">${["R", "2", "0", "8"].map((k, i) => `<use href="#k${k}" data-c="${k.toLowerCase()}" x="${i * 114}" width="100" height="110"/>`).join("")}</svg>`;
  const NAV: [string, string][] = [["Projects", "projects"], ["Services", "services"], ["About", "about"], ["Journal", "journal"], ["Contact", "contact"], ["The Room", "room"]];
  const links = NAV.map(([n, h]) => `<a href="${to(h)}">${n}</a>`).join("");
  const header = `<header class="head wrap"><a class="chip" href="${to("home")}" aria-label="R208, home">${logo()}</a><div class="bar">${SOUND}<button class="sun" aria-label="Switch theme">${SUN}</button><nav aria-label="Main">${links}</nav><button id="mb" aria-label="Menu" aria-expanded="false" aria-controls="sheet"><i></i><i></i></button></div></header>
<div class="sheet" id="sheet"><div class="in"><nav aria-label="Menu"><a href="${to("home")}">Home</a>${links}<a href="${to("contact")}">Start a project</a></nav><div class="extra"></div><p>${MAIL}</p></div></div>`;
  const footer = `<footer class="foot wrap"><div class="g"><div>${logo("word")}<p class="mute">Digital agency in Abuja, Nigeria. Working with clients anywhere.</p></div>
<nav aria-label="Services"><h2>Services</h2><ul>${NEWEST.map((s) => `<li><a href="${to("service-" + s.slug)}">${esc(s.name)}</a></li>`).join("")}</ul></nav>
<nav aria-label="Pages"><h2>R208</h2><ul>${NAV.map(([n, h]) => `<li><a href="${to(h)}">${n}</a></li>`).join("")}</ul></nav>
<div><h2>Contact</h2><ul><li><a href="mailto:${MAIL}">${MAIL}</a></li><li class="mute">Abuja, Nigeria</li><li class="mute">Replies within one business day</li></ul></div></div>
<div class="base"><span>© ${new Date().getFullYear()} R208 Technologies</span><a href="${to("privacy")}">Privacy</a><a href="${to("terms")}">Terms</a><a href="${to("status")}">Status</a></div></footer>`;

  /* a letter on a small key. Pressing that key on a real keyboard does the same as clicking it */
  const capKey = (k: string) => `<kbd class="k1" aria-hidden="true">${esc(k)}</kbd>`;

  const pick = (about?: string) =>
    `<fieldset><legend>What do you need? <small class="desk">Click a key or press its letter.</small></legend><div class="pick">${NEWEST.map((s) => `<label data-key="${s.letter.toLowerCase()}"><input type="checkbox" name="service" value="${esc(s.name)}"${about === s.slug ? " checked" : ""}><span>${capKey(s.letter)}${esc(s.name)}</span></label>`).join("")}</div></fieldset>`;
  /* the same form at the foot of every page and, with budget and company, on the contact page */
  const form = (all: boolean, about?: string) => {
    const id = all ? "c" : "f";
    return `<form class="write" action="/api/contact" method="post" novalidate>${pick(about)}
<div class="pair"><div class="fld"><label for="${id}-name">Your name</label><input id="${id}-name" name="name" autocomplete="name" required maxlength="120"></div><div class="fld"><label for="${id}-email">Email</label><input id="${id}-email" name="email" type="email" inputmode="email" autocomplete="email" required maxlength="200"></div></div>
${all ? `<div class="fld"><label for="${id}-co">Company (optional)</label><input id="${id}-co" name="company" autocomplete="organization" maxlength="160"></div>
<fieldset><legend>Budget</legend><div class="pick">${BUDGETS.map((b, i) => `<label><input type="radio" name="budget" value="${esc(b)}"${i ? "" : " checked"}><span>${esc(b)}</span></label>`).join("")}</div></fieldset>` : ""}
<div class="fld"><label for="${id}-msg">About the project</label><textarea id="${id}-msg" name="message" required maxlength="4000" placeholder="What you need, when you need it and anything we should look at"></textarea></div>
<div class="hp" aria-hidden="true"><label>Leave this empty <input name="website" tabindex="-1" autocomplete="off"></label></div>
<div class="send"><button class="btn go enter" type="submit">Send message<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 5v6a3 3 0 0 1-3 3H5M9 10l-4 4 4 4"/></svg></button><p class="mute">We reply within one business day.</p></div><div class="said" role="status" tabindex="-1" hidden></div></form>`;
  };
  const start = (h = "Start a project", p = "Tell us what you need. We will reply with questions, a plan and a fixed price.", about?: string) =>
    `<section class="start wrap" id="start" aria-labelledby="start-h"><div class="cols"><div class="lead"><h2 id="start-h">${esc(h)}</h2><p class="big">${esc(p)}</p><p class="alt">Prefer email? <a href="mailto:${MAIL}">${MAIL}</a></p></div>${form(false, about)}</div></section>`;

  const tile = (b: string, p: string, n = 0) => `<li class="tile up" style="--i:${n}"><h3>${esc(b)}</h3><p>${esc(p)}</p></li>`;
  const steps = (h: string) => `<h2>${esc(h)}</h2><ol class="how">${STEPS.map(([a, b], i) => `<li class="up" style="--i:${i}"><h3>${a}</h3><p class="mute">${b}</p></li>`).join("")}</ol>`;
  const faq = (list: Faq[], bg: string, h = "Questions people ask") =>
    `<section class="${bg} wrap faq"><div class="cols"><h2>${esc(h)}</h2><div>${list.map(([q, a]) => `<div class="qa up"><h3>${esc(q)}</h3><p>${esc(a)}</p></div>`).join("")}</div></div></section>`;
  const card = (p: ProjectView) =>
    `<a class="pj up" href="${to("project-" + esc(p.slug))}"><span class="shot">${cover(p) ? `<img src="${esc(cover(p))}" alt="" width="1200" height="900" loading="lazy" decoding="async">` : ""}</span><h3>${esc(p.name)}</h3><span>${esc(p.catLabel)}</span></a>`;
  const ordered = (list: ProjectView[]) => [...list.filter((p) => p.featured), ...list.filter((p) => !p.featured)];

  /* ---------- what search engines and AI assistants read ---------- */
  const faqLd = (list: Faq[]) => ({ "@type": "FAQPage", mainEntity: list.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) });
  const orgLd = {
    "@type": ["Organization", "ProfessionalService"], "@id": ORG, name: "R208", legalName: "R208 Technologies", alternateName: ["R208 Technologies", "Room 208"], url: SITE + "/",
    logo: { "@type": "ImageObject", url: SITE + "/site/logo.png", width: 512, height: 512 }, image: SITE + "/site/share.png", email: MAIL, description: HOME.desc,
    address: { "@type": "PostalAddress", addressLocality: "Abuja", addressCountry: "NG" }, areaServed: ["Nigeria", "Worldwide"], priceRange: "$$",
    founder: { "@type": "Person", name: "Terence Bentem", url: "https://terencebentem.xyz/" }, numberOfEmployees: { "@type": "QuantitativeValue", value: people.length },
    contactPoint: { "@type": "ContactPoint", contactType: "sales", email: MAIL, url: full("contact"), availableLanguage: "English" }, knowsAbout: list.map((s) => s.name),
    hasOfferCatalog: { "@type": "OfferCatalog", name: "Services", itemListElement: list.map((s) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: s.name, description: s.lede, url: full("service-" + s.slug) } })) },
  };
  const brief = { "@id": ORG };

  /* ---------- the page around every page ---------- */
  const render = (p: Page): string => {
    const url = full(p.name), img = p.image && p.image.startsWith("/") ? SITE + p.image : p.image || SITE + "/site/share.png";
    const graph = [
      ...(p.name === "home" ? [orgLd, { "@type": "WebSite", "@id": SITE + "/#website", url: SITE + "/", name: "R208", publisher: brief, inLanguage: "en" }] : [{ "@type": "Organization", "@id": ORG, name: "R208", url: SITE + "/", logo: SITE + "/site/logo.png" }]),
      ...(p.crumbs ? [{ "@type": "BreadcrumbList", itemListElement: [["Home", "home"], ...p.crumbs].map(([n, h], i) => ({ "@type": "ListItem", position: i + 1, name: n, item: full(h) })) }] : []),
      ...(p.ld || []),
    ];
    return `<!DOCTYPE html>
<html lang="en" data-at="${at}"${live ? ` data-live data-v="${v}"${analytics ? " data-analytics" : ""}` : ""}><head><meta charset="utf-8"><title>${esc(p.title)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${esc(clip(p.desc))}">
${p.noindex ? `<meta name="robots" content="noindex">` : `<link rel="canonical" href="${url}"><meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">
<meta property="og:site_name" content="R208"><meta property="og:type" content="${p.type || "website"}"><meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(clip(p.desc))}"><meta property="og:url" content="${url}"><meta property="og:image" content="${esc(img)}"><meta property="og:locale" content="en_US"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${json({ "@context": "https://schema.org", "@graph": graph })}</script>`}
<link rel="icon" href="${at}favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${at}touch.png"><meta name="theme-color" content="#1F2933">
<script src="${at}loader.js${v}"></script><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="${at}site.css${v}"><noscript><link rel="stylesheet" href="${FONT}"><style>.up{opacity:1!important;transform:none!important}</style></noscript></head>
<body>${SYMBOLS}
<a class="skip" href="#view">Skip to the content</a>
${header}
<div id="view" tabindex="-1" class="${p.name === "home" ? "home" : "page"}" data-page="${p.name.replace("/", "-")}">${p.body}</div>
${footer}
${p.scripts === "home" ? `<script src="${at}lenis.min.js${v}" defer></script><script src="${at}three.min.js${v}" defer></script><script src="${at}app.js${v}" defer></script><script src="${at}parts.js${v}" defer></script><script src="${at}home.js${v}" defer></script>` : `<script src="${at}app.js${v}" defer></script>`}</body></html>
`;
  };

  /* ---------- the pages ---------- */
  const home = (projects: ProjectView[]) => {
    const work = ordered(projects).slice(0, 6), serv = list;
    const data = {
      serv: serv.map((s) => [s.letter, s.name, s.name, "", to("service-" + s.slug)]),
      part: serv.map((s, i) => [i, s.short]),
      work: work.map((p) => [cover(p), p.name, p.catLabel, clip(p.intro, 150), to("project-" + p.slug), cover(p, true)]),
      say: { open: HOME.tipOpen, openTouch: HOME.tipOpenTouch, touch: HOME.tipTouch },
    };
    return render({
      name: "home", title: HOME.title, desc: HOME.desc, scripts: "home",
      body: `<canvas id="gl" aria-hidden="true"></canvas>${serv.map((s, i) => `<button class="lab" data-i="${i}" tabindex="-1"><b>${capKey(s.letter)}${esc(s.name)}</b></button>`).join("")}<script type="application/json" id="data">${json(data)}</script>
<main><section class="hero" data-s="hero"><div class="pin wrap" id="key"><h1 class="vl lf" style="--vx:44vw">${esc(HOME.h1)}</h1><div class="low vl lf" style="--vx:18vw"><div><p class="intro">${esc(HOME.intro)}</p><p id="tip" class="mute">${esc(HOME.tip)}</p><button id="shut" hidden>Close the key</button></div></div><img class="fk" alt="" width="900" height="900"></div></section>
<section data-s="services"><div class="pin wrap"><div class="cap all off vl lf" id="all"><h2>What we do</h2><p>Eight services. Pick one<span class="desk">, or press its letter on your keyboard</span>.</p></div><div class="cap off vl lf" id="cap"><div id="ci" aria-live="polite"><span class="k" id="ck"></span><h2 id="ch"></h2><p id="cp"></p></div><a class="key more" id="cl" href="${to("services")}" data-key="enter">About this service<kbd class="ent desk" aria-hidden="true">Enter</kbd></a></div><img id="fp" alt="" width="360" height="360"><div class="rail off" id="rail" role="group" aria-label="Choose a service">${serv.map((s, i) => `<button data-i="${i}" data-key="${s.letter.toLowerCase()}" aria-label="${esc(s.name)}">${s.letter}</button>`).join("")}</div></div>
<div class="sr"><h2>Services</h2><ul>${serv.map((s) => `<li><a tabindex="-1" href="${to("service-" + s.slug)}">${esc(s.name)}</a>: ${esc(s.lede)}</li>`).join("")}</ul></div></section>
<section data-s="work" style="--n:${work.length}"><div class="pin wrap"><div class="hd vl"><h2>Recent projects</h2><div class="dots" role="group" aria-label="Choose a project">${work.map((p, i) => `<button data-i="${i}" data-key="${i + 1}" aria-label="${esc(p.name)}">${i + 1}</button>`).join("")}</div></div><div class="meta vl"><div id="wi" class="wi" aria-live="polite"><i id="wk"></i><h3 id="wt"></h3><p id="wd"></p></div><a class="btn go" id="wl" href="${to("projects")}" data-key="enter">See the project</a></div></div>
<div class="sr"><h2>Projects by R208</h2><ul>${work.map((p) => `<li><a tabindex="-1" href="${to("project-" + p.slug)}">${esc(p.name)}</a> (${esc(p.catLabel)}): ${esc(p.intro)}</li>`).join("")}</ul></div></section>
<section data-s="team" class="wrap"><h2>Meet the team</h2><ul class="line">${people.map((p, i) => `<li data-i="${i}" tabindex="0"${i ? "" : " class=on"}><div><b>${esc(p.name.replace(/ “.*?”/, ""))}</b><span>${esc(LINE_ROLES[p.name] || p.role)}</span></div><img loading="lazy" decoding="async" src="${at}team/${i + 1}.webp" alt="" width="640" height="640"></li>`).join("")}</ul><div class="links"><a class="btn" href="${to("about")}">About the team</a><a class="btn" href="${to("room")}">Visit the Room</a></div></section>
<section data-s="process"><div class="pin wrap"><h2>How a project runs</h2><ol class="now">${STEPS.map(([a, b], i) => `<li><i aria-hidden="true"><b></b></i><div><h3>${a}</h3><p>${b}${i === 2 ? ` <small aria-hidden="true">This key: <b id="cn">0</b> presses.</small>` : ""}</p></div></li>`).join("")}</ol><img class="fk" alt="" width="900" height="900"></div></section>
<section data-s="contact"><div class="pin wrap"><h2>What can we build for you?</h2><div class="low"><a class="btn go" id="go" href="#start">Start a project</a><div class="say"><a href="mailto:${MAIL}">${MAIL}</a><a href="${to("room")}">Visit the Room</a></div></div></div></section></main>${start("Start a project")}`,
    });
  };

  const servicesPage = () => render({
      name: "services", title: "Web Design, Branding, AI & Security Services | R208",
      desc: "R208's services: web design and development, UI/UX, graphic design, cybersecurity, 3D, video editing, AI automation and copywriting, from one team in Abuja, Nigeria.",
      crumbs: [["Services", "services"]],
      ld: [{ "@type": "ItemList", name: "R208 services", itemListElement: list.map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.name, url: full("service-" + s.slug) })) }, faqLd(SERVICES_FAQ)],
      body: `<main><section class="top wrap b1"><h1>Eight services, one team</h1><p class="lede up">Hire us for one of them or hand us the whole project. The same people stay on it from start to finish.</p></section>
<section class="b1 wrap" style="padding-top:0"><div class="stack"><div class="st" aria-hidden="true">${list.map((_, i) => `<img src="${at}parts/${i}.webp" alt="" width="360" height="360" style="top:${TOPS[i]}px;z-index:${8 - i}" draggable="false">`).join("")}</div><div>${list.map((s, i) => `<a class="row" href="${to("service-" + s.slug)}" data-key="${s.letter.toLowerCase()}"><img src="${at}parts/${i}.webp" alt="" width="360" height="360" loading="lazy"><b>${esc(s.name)}</b><span>${esc(s.short)}</span><i aria-hidden="true">${s.letter}</i></a>`).join("")}${more.map((r) => `<a class="row" href="${to("service-" + esc(r.slug))}"><img src="${at}parts/key.webp" alt="" width="360" height="360" loading="lazy"><b>${esc(r.name)}</b><span>${esc(r.lede || r.tags)}</span></a>`).join("")}</div></div></section>
<section class="wrap bg2">${steps("How a project runs")}</section>${faq(SERVICES_FAQ, "b1")}</main>${start("Not sure which one you need?", "Tell us the problem and we will tell you what it takes to fix it.")}`,
    });

  const servicePage = (slug: string, projects: ProjectView[]): string | null => {
    const s = list.find((x) => x.slug === slug);
    if (!s) {
      const r = more.find((x) => x.slug === slug);
      if (!r) return null;
      return render({
        name: "service-" + r.slug, title: `${r.name} | R208`, desc: r.lede || r.tags, crumbs: [["Services", "services"], [r.name, "service-" + r.slug]],
        ld: [{ "@type": "Service", name: r.name, description: r.lede, provider: brief, areaServed: "Worldwide", url: full("service-" + r.slug) }],
        body: `<main><section class="top wrap b1"><h1 class="mid">${esc(r.name)}</h1><p class="lede up">${esc(r.lede)}</p>${r.tags ? `<p class="up" style="margin-top:20px">${esc(r.tags)}</p>` : ""}</section><section class="wrap bg2">${steps("How it works")}</section></main>${start("Ask us for a price", `Tell us about your project and we will send a fixed price for ${r.name}.`)}`,
      });
    }
    const i = PART_OF[slug], n = list[(i + 1) % list.length];
    const rel = [...ordered(projects).filter((p) => p.cats.split(" ").includes(s.cat)), ...(ALSO[s.cat] || []).flatMap((x) => projects.filter((p) => p.slug === x))].filter((p, k, a) => a.indexOf(p) === k).slice(0, 2);
    return render({
      name: "service-" + s.slug, title: s.title, desc: s.desc, crumbs: [["Services", "services"], [s.name, "service-" + s.slug]],
      ld: [{ "@type": "Service", "@id": full("service-" + s.slug) + "#service", name: s.name, serviceType: s.name, description: s.lede, provider: brief, areaServed: "Worldwide", url: full("service-" + s.slug), hasOfferCatalog: { "@type": "OfferCatalog", name: "What you get", itemListElement: s.items.map(([a, b]) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: a, description: b } })) } }, faqLd(s.faq)],
      body: `<main><section class="top wrap b1"><div class="two"><div><h1 class="mid">${esc(s.name)}</h1><p class="lede up">${esc(s.lede)}</p><div class="links up"><a class="btn go" href="#start" data-about="${esc(s.name)}">Get a price</a></div></div><div><div class="spin" data-part="${i}" style="--a:url(${at}parts/big-${i}.webp);--b:url(${at}parts/big-${i}-dark.webp)" role="img" tabindex="0" aria-label="Part of a keyboard key in 3D. Drag it, or use the arrow keys, to turn it."></div><p class="hint">Drag to turn it</p></div></div></section>
<section class="wrap bg2"><p class="big up" style="max-width:52ch">${esc(s.about)}</p><h2 style="margin-top:var(--pad)">What you get</h2><ul class="tiles">${s.items.map(([a, b], j) => tile(a, b, j)).join("")}</ul></section>
<section class="b1 wrap">${steps("How it works")}</section>
${rel.length ? `<section class="wrap bg2"><h2>Projects we did this for</h2><div class="wall" style="margin-top:48px">${rel.map(card).join("")}</div></section>` : ""}
${faq(s.faq, rel.length ? "b1" : "bg2")}
<section class="${rel.length ? "bg2" : "b1"} wrap"><a class="next" href="${to("service-" + n.slug)}"><div><small>Next service</small><h2 class="plain">${esc(n.name)}</h2></div><img src="${at}parts/${(i + 1) % 8}.webp" alt="" width="360" height="360" loading="lazy"></a></section></main>${start("Get a fixed price", "Tell us about the project. We will reply with questions, a plan and a price in writing.", s.slug)}`,
    });
  };

  const projectsPage = (projects: ProjectView[], quotes: QuoteView[] = []) => {
    const all = ordered(projects), said = quotes.filter((q) => q.quote && !EXAMPLE_QUOTES.some((x) => q.role.includes(x)));
    return render({
      name: "projects", title: "Our Work: Websites, Apps & Automation | R208",
      desc: "Projects by R208: a plant shop, a roofing company website, an AI browser extension, a Telegram bot and two Flutter apps. See the problem, the build and the result.",
      crumbs: [["Projects", "projects"]],
      ld: [{ "@type": "CollectionPage", name: "Projects by R208", url: full("projects"), mainEntity: { "@type": "ItemList", itemListElement: all.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, url: full("project-" + p.slug) })) } }],
      body: `<main><section class="top wrap b1"><h1>Our work</h1><p class="lede up">Websites, apps, bots and browser tools. Open a project to see the problem, what we built and where to try it.</p></section><section class="wrap bg2"><div class="wall">${all.map(card).join("")}</div></section>${said.length ? `<section class="b1 wrap"><h2>What clients say</h2><div class="quotes">${said.map((q, i) => `<figure class="tile up" style="--i:${i}"><blockquote>${esc(q.quote)}</blockquote><figcaption><b>${esc(q.name)}</b><span>${esc(q.role)}</span></figcaption></figure>`).join("")}</div></section>` : ""}</main>${start("Start your project")}`,
    });
  };

  const projectPage = (p: ProjectView, assets: AssetView[], next: ProjectView | null) => {
    const img = cover(p), film = safeSrc(p.heroVideoUrl), app = isPreviewUrl(p.previewUrl) ? p.previewUrl.trim() : "";
    /* on the real site the preview has a short address of its own; next.config.ts sends it to the right file */
    const short = live && app.match(/^\/previews\/([a-z0-9-]+)\/index\.html$/i);
    const open = !app ? "" : p.previewDevice === "browser" ? (short ? "/open/" + short[1] : app) : short ? "/try/" + short[1] : "/previews/phone.html?src=" + encodeURIComponent(app);
    const pics = assets.filter((a) => a.kind === "image"), files = assets.filter((a) => a.kind === "file");
    const src = (a: AssetView) => a.url || `/api/files/${a.id}`;
    const media = film
      ? `<div class="reel shot pull"><video src="${esc(file(film))}"${img ? ` poster="${esc(img)}"` : ""} preload="none" playsinline loop muted aria-label="A short film about ${esc(p.name)}"></video><button class="btn go">Play the film</button></div>`
      : img ? `<div class="shot pull reel"><img src="${esc(img)}" alt="${esc(p.name)}" width="1200" height="900">${open ? `<a class="btn go" href="${esc(file(open))}" target="_blank" rel="noopener">Try the app</a>` : ""}</div>` : "";
    const facts: [string, string][] = [["Client", p.client], ["Year", p.year], ["Type", p.catLabel], ["Our role", p.role]];
    const buttons = `${open && (film || !img) ? `<a class="btn go" href="${esc(file(open))}" target="_blank" rel="noopener">Try the app</a>` : ""}${p.links.filter((l) => l.url && l.label).map((l) => `<a class="btn" href="${esc(safeHref(l.url))}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join("")}`;
    return render({
      name: "project-" + p.slug, title: `${p.name}: ${p.catLabel || "Project"} | R208`, desc: p.intro, type: "article", image: img || undefined, crumbs: [["Projects", "projects"], [p.name, "project-" + p.slug]],
      ld: [{ "@type": "CreativeWork", "@id": full("project-" + p.slug) + "#work", name: p.name, headline: p.name, description: p.intro, url: full("project-" + p.slug), image: img ? (img.startsWith("/") ? SITE + img : img) : undefined, dateCreated: p.year, dateModified: iso(p.updatedAt), genre: p.catLabel, creator: brief, sameAs: p.links.map((l) => l.url).filter((u) => /^https?:/.test(u)) }],
      body: `<main><section class="top${media ? " tall" : ""} wrap b1"><h1 class="mid">${esc(p.name)}</h1><p class="lede up" style="max-width:52ch">${esc(p.intro)}</p><dl class="facts up">${facts.filter((f) => f[1]).map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl></section>
<section class="wrap bg2"${media ? ` style="padding-top:0"` : ""}>${media}<div class="cols"${media ? ` style="margin-top:var(--pad)"` : ""}><div>${buttons ? `<div class="links stackl">${buttons}</div>` : ""}${files.length ? `<div class="files"><h2 class="plain">Downloads</h2><ul>${files.map((a) => `<li><a href="${esc(src(a))}?download=1" download>${esc(a.caption || a.filename)}</a> <span class="mute">${size(a.size)}</span></li>`).join("")}</ul></div>` : ""}</div><div class="read">${p.sections.map((s) => `<div class="up"><h2 class="plain">${esc(s.heading)}</h2>${s.body.split(/\n{2,}/).map((x) => `<p>${s.bold ? `<strong>${esc(x)}</strong>` : esc(x)}</p>`).join("")}</div>`).join("")}</div></div></section>
${pics.length ? `<section class="b1 wrap"><div class="shots">${pics.map((a) => `<figure class="up"><span class="shot"><img src="${esc(src(a))}" alt="${esc(a.caption || p.name)}" loading="lazy" decoding="async"></span>${a.caption ? `<figcaption>${esc(a.caption)}</figcaption>` : ""}</figure>`).join("")}</div></section>` : ""}
${next ? `<section class="wrap bg2"><a class="next" href="${to("project-" + esc(next.slug))}"><div><small>Next project</small><h2 class="plain">${esc(next.name)}</h2></div>${cover(next) ? `<img style="border-radius:16px" src="${esc(cover(next))}" alt="" width="1200" height="900" loading="lazy">` : ""}</a></section>` : ""}</main>${start("Need something like this?")}`,
    });
  };

  const face = (p: Person, i: number) =>
    `<details class="up" style="--i:${i % 5}"><summary><span class="face"><img src="${at}team/${i + 1}.webp" alt="" width="640" height="640" loading="lazy" decoding="async"></span><span class="nm"><b>${esc(p.name)}</b><span>${esc(p.role)}</span></span></summary><div class="more">${p.aka ? `<p class="mute">${esc(p.aka)}</p>` : ""}<p>${esc(p.bio)}</p><dl><div><dt>Off the clock</dt><dd>${esc(p.off)}</dd></div><div><dt>Interests</dt><dd>${esc(p.into)}</dd></div></dl><ul>${p.links.map(([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join("")}</ul></div></details>`;
  const about = () => render({
    name: "about", title: "About R208 | Digital Agency in Abuja, Nigeria",
    desc: "Meet R208, a digital agency of ten designers, developers, artists and engineers in Abuja, Nigeria, and see how the team works with clients anywhere.",
    crumbs: [["About", "about"]],
    ld: [{ "@type": "AboutPage", name: "About R208", url: full("about"), mainEntity: brief }, { "@type": "Organization", "@id": ORG, name: "R208", employee: people.map((p) => ({ "@type": "Person", name: p.name.replace(/ “.*?”/, ""), jobTitle: p.role, worksFor: brief, sameAs: p.links.map((l) => l[1]) })) }, faqLd(ABOUT_FAQ)],
    body: `<main><section class="top wrap b1"><h1>Ten people, one room</h1><p class="lede up">R208 is a digital agency in Abuja, Nigeria. The name comes from Room 208, where the first project was built.</p></section>
<section class="wrap bg2"><div class="cols"><h2>Why we work as one team</h2><div class="stackv big"><p class="up">Good work often falls apart on its way from the designer to the developer to the next person in line. R208 started as a way to fix that.</p><p class="up">So design, code, security, 3D, video and writing all sit in the same team. You talk to the people doing the work, and you get a date you can plan around.</p></div></div></section>
<section class="b1 wrap"><h2>How we work with you</h2><ul class="rules">${RULES.map(([a, b], i) => tile(a, b, i)).join("")}</ul></section>
<section class="b3 wrap" id="team"><h2>Meet the team</h2><div class="crew">${people.map(face).join("")}</div></section>
<section class="b1 wrap"><div class="door"><div><h2>Visit the Room</h2><p class="big up" style="margin-top:22px">The Room is our office in 3D. Walk around, click on people to meet them, and play chess or word tiles with them.</p><div class="links up"><a class="btn go" href="${to("room")}">Enter the Room</a></div></div><a class="shot up" href="${to("room")}" aria-label="Enter the Room"><img src="${at}room.webp" alt="Room 208 in 3D, with the R208 team inside" width="1280" height="720" loading="lazy" decoding="async"></a></div></section>${faq(ABOUT_FAQ, "bg2", "About R208, in short")}</main>${start("Work with us")}`,
  });

  const contact = () => render({
    name: "contact", title: "Contact R208 | Start a Project", desc: `Tell R208 what you need and get a reply within one business day, then a written scope with a fixed price. Email ${MAIL} or use the form.`,
    crumbs: [["Contact", "contact"]], ld: [{ "@type": "ContactPage", name: "Contact R208", url: full("contact"), mainEntity: brief }],
    body: `<main><section class="top wrap b1"><h1>Start a project</h1><p class="lede up">Tell us what you need. Someone who would work on it will reply within one business day.</p></section>
<section class="wrap bg2"><div class="cols ask">${form(true)}
<aside class="side"><div><h2 class="plain h3">Email</h2><p style="margin-top:8px"><a href="mailto:${MAIL}">${MAIL}</a></p></div><div><h2 class="plain h3">Location</h2><p class="mute" style="margin-top:8px">Abuja, Nigeria.<br>We work with clients anywhere.</p></div><div><h2 class="plain h3">What happens next</h2><p class="mute" style="margin-top:8px">We reply, talk it through with you, then send a written scope with a fixed price. Work starts once you approve it.</p></div></aside></div></section></main>`,
  });

  /* a page of plain text: a heading, a line under it and sections */
  const paper = (name: string, title: string, desc: string, lede: string, parts: [string, string][], updated: string) => render({
    name, title: `${title} | R208`, desc, crumbs: [[title, name]],
    body: `<main><section class="top wrap b1"><h1 class="mid">${title}</h1><p class="lede up">${lede}</p></section><section class="wrap bg2"><article class="post">${parts.map(([h, x], i) => `<h2${i ? "" : ` style="margin-top:0"`}>${h}</h2>${x}`).join("")}<p class="mute" style="margin-top:48px">Last updated: ${updated}</p></article></section></main>`,
  });
  const mailto = `<a href="mailto:${MAIL}">${MAIL}</a>`;

  const privacy = () => paper("privacy", "Privacy", "What the R208 website keeps about you, why, and how to have it deleted.", "What this website keeps about you, and why.", [
    ["When you write to us", `<p>The contact form sends us your name, your email address and your message, along with the services, company and budget if you fill them in. We keep them so we can reply and work on your project. We also store the IP address the message came from, which helps us stop spam. It is removed from your message after about 30 days.</p>`],
    ["Cookies and your device", `<p>This website sets no cookies for visitors. Your browser remembers whether you chose light or dark mode, which key sound you like and where you were on a page. That stays on your device and is never sent to us. The only cookie we use keeps our own team signed in to the admin panel.</p>`],
    ["Analytics", analytics ? `<p>We count visits with Vercel Web Analytics, so we know which pages people read. It uses no cookies, does not follow you to other websites and does not tell us who you are. There are no advertising trackers.</p>` : `<p>This website has no analytics and no advertising trackers.</p>`],
    ["Who else handles your data", `<p>The site runs on Vercel, which receives the technical details of each visit so it can deliver the pages. Messages are stored in a database at Neon and may be passed to our inbox by an email service. The fonts come from Google Fonts, so Google receives a request from your browser for them. We do not sell your data or give it to anyone for advertising. Links to other websites follow the rules of those websites.</p>`],
    ["See, correct or delete your data", `<p>Write to ${mailto} from the address you used, and we will show you what you sent us, correct it or delete it.</p>`],
  ], "30 December 2026");

  /* the privacy policy of the Pathways app: a page of its own, for the app stores and for people who use the app */
  const pathwaysPrivacy = () => render({
    name: "pathways-privacy", title: "Pathways Privacy Policy | R208", desc: "The privacy policy of Pathways, a personal growth app by R208 Technologies: what the app collects, how it is used, and how to delete your data.",
    crumbs: [["Projects", "projects"], ["Pathways privacy policy", "pathways-privacy"]],
    body: `<main><section class="top wrap b1"><h1 class="mid">Privacy Policy for Pathways</h1><dl class="facts up"><div><dt>Effective date</dt><dd>${PATHWAYS_POLICY.effective}</dd></div><div><dt>Developer</dt><dd>R208 Technologies</dd></div><div><dt>Contact</dt><dd>${mailto}</dd></div></dl></section><section class="wrap bg2"><article class="post"><p style="margin-top:0">${PATHWAYS_POLICY.intro}</p>${PATHWAYS_POLICY.body}</article></section></main>`,
  });

  const terms = () => paper("terms", "Terms of service", "The terms for using the R208 website, and how they relate to project work.", "The rules for using this website.", [
    ["What this covers", `<p>These terms cover the website at ${SITE.replace("https://www.", "")}. By using it, you accept them. Project work is separate: it follows the written scope and price that you and R208 both approve before work starts.</p>`],
    ["Prices and information", `<p>Prices on this website are typical ranges to help you plan. They are not an offer. The price for your project is the one in your written scope. We try to keep everything here correct, but it can go out of date.</p>`],
    ["What belongs to whom", `<p>The design, text, code and characters on this website belong to R208 or to the people who licensed them to us. Client names, logos and project pictures belong to their owners. You may link to any page and quote short parts with a link. Please ask before you copy more than that.</p>`],
    ["App previews and the Room", `<p>Some projects can be tried in your browser, and the Room has a few games. They use sample data and are there to look around in. Please don’t enter real personal details or passwords in them.</p>`],
    ["Fair use", `<p>Don’t try to break into this website, overload it, or send spam or harmful files through its forms. If you find a security problem, please tell us at ${mailto} before you tell anyone else, so we can fix it.</p>`],
    ["Our responsibility", `<p>The website is provided as it is. As far as the law allows, R208 is not responsible for loss caused by using it or by it being unavailable. Nothing here limits rights that the law says cannot be limited.</p>`],
    ["Changes and law", `<p>We may update these terms, and the date below shows when we last did. They follow the laws of the Federal Republic of Nigeria.</p>`],
    ["Questions", `<p>Write to ${mailto}.</p>`],
  ], "30 December 2026");

  /* whether everything is working, read from /api/health by the page itself */
  const status = () => render({
    name: "status", title: "Status | R208", desc: "Whether the R208 website, its content and its contact form are working right now.", noindex: true,
    body: `<main><section class="top wrap b1"><h1>Status</h1><p class="lede up">Whether the website is working right now.</p></section><section class="wrap bg2"><div class="health" aria-live="polite"><div><b>Website</b><span>Working</span></div><div data-h="db"><b>Projects and journal</b><span>Checking</span></div><div data-h="db"><b>Contact form</b><span>Checking</span></div></div><p class="mute" data-h="at" style="margin-top:26px"></p><p style="margin-top:26px">Something not working for you? Write to ${mailto}.</p></section></main>`,
  });

  const missing = () => render({
    name: "404", title: "Page not found | R208", desc: "This page does not exist.", noindex: true,
    body: `<main><section class="top wrap b1 tall"><div class="two half"><div><h1 class="mid">Page not found</h1><p class="lede up">This page has moved or never existed.</p><div class="links up"><a class="btn go" href="${to("home")}">Go to the home page</a><a class="btn" href="${to("projects")}">See our work</a></div></div><div><div class="spin wide" data-part="8" style="--a:url(${at}parts/big-8.webp);--b:url(${at}parts/big-8-dark.webp)" role="img" tabindex="0" aria-label="The keys 4, 0 and 4 in 3D. The 0 has come off. Click it, or press 0, to put it back."></div><p class="hint"><span class="desk">Click the keys, or press 0, to put the 0 back.</span><span class="touch">Tap the keys to put the 0 back.</span></p></div></div></section></main>`,
  });
  /* one message on a page of its own: an error, or the answer to a form that was sent without JavaScript */
  const note = (title: string, text: string) => render({
    name: "note", title: `${title} | R208`, desc: text, noindex: true,
    body: `<main><section class="top wrap b1 tall"><h1 class="mid">${esc(title)}</h1><p class="lede up">${esc(text)}</p><div class="links up"><a class="btn go" href="${to("home")}">Go to the home page</a><a class="btn" href="mailto:${MAIL}">Email us</a></div></section></main>`,
  });

  const room = () => render({
    name: "room", title: "The Room: Walk Around Our Office in 3D | R208", desc: "Room 208 in 3D, with the R208 team inside. Look around, click on people to meet them, and play chess, word tiles or a beat machine in your browser.", crumbs: [["The Room", "room"]],
    body: `<main><h1 class="sr">The Room</h1><p class="sr">Room 208 is the R208 office in 3D. Look around, click on people to meet them, and play chess, word tiles or a beat machine.</p><iframe class="room3d" src="${live ? "/" : ""}room-3d.html" title="The Room: Room 208 in 3D" allow="autoplay"></iframe></main>`,
  });

  /* ---------- the journal ---------- */
  const journal = (posts: ListedPost[]) => render({
    name: "journal", title: "Journal: Website Costs, Design & Development Advice | R208", desc: "Plain answers from R208 on what websites and apps cost, how they are built and how to keep them running.", crumbs: [["Journal", "journal"]],
    ld: [{ "@type": "Blog", "@id": full("journal") + "#blog", name: "R208 Journal", url: full("journal"), publisher: brief, blogPost: posts.map((p) => ({ "@type": "BlogPosting", headline: p.title, url: full("journal/" + p.slug), datePublished: iso(p.publishedAt) })) }],
    body: `<main><section class="top wrap b1"><h1>Journal</h1><p class="lede up">Plain answers on what websites and apps cost, how they are built and how to keep them running.</p></section><section class="wrap bg2">${posts.map((p) => `<a class="entry" href="${to("journal/" + esc(p.slug))}"><time datetime="${(iso(p.publishedAt) || "").slice(0, 10)}">${day(p.publishedAt)}</time><div><h2 class="plain h3">${esc(p.title)}</h2><p>${esc(p.excerpt)}</p></div><span class="key" style="min-height:48px;padding:0 20px">Read it</span></a>`).join("") || `<p class="big">The first post is on its way.</p>`}</section></main>${start("Have a question we should answer?", "Ask us here. If other people would find the answer useful, we will write it up.")}`,
  });
  const post = (p: PostView) => {
    const name = "journal/" + p.slug, pic = safeSrc(p.coverUrl);
    return render({
      name, title: (p.seoTitle || p.title) + " | R208", desc: p.seoDescription || p.excerpt, type: "article", image: pic || undefined, crumbs: [["Journal", "journal"], [p.title, name]],
      ld: [{ "@type": "BlogPosting", headline: p.title, description: p.seoDescription || p.excerpt, url: full(name), mainEntityOfPage: full(name), datePublished: iso(p.publishedAt), dateModified: iso(p.updatedAt || p.publishedAt), author: { "@type": "Organization", "@id": ORG, name: "R208", url: SITE + "/" }, publisher: brief, image: pic ? (pic.startsWith("/") ? SITE + pic : pic) : SITE + "/site/share.png", keywords: p.tags.split(" ").filter(Boolean).join(", ") }],
      body: `<main><section class="top wrap b1"><h1 class="long">${esc(p.title)}</h1><p class="lede up" style="max-width:48ch">${esc(p.excerpt)}</p><p class="up" style="margin-top:22px"><time datetime="${(iso(p.publishedAt) || "").slice(0, 10)}">${day(p.publishedAt)}</time></p></section><section class="wrap bg2">${pic ? `<div class="shot postpic"><img src="${esc(pic)}" alt=""></div>` : ""}<article class="post">${markdown(p.body)}</article></section></main>${start("Want a fixed price?")}`,
    });
  };

  /* a plain-text guide to the site for AI assistants: https://llmstxt.org */
  const llms = (projects: ProjectView[], posts: ListedPost[]) => `# R208

> R208 (R208 Technologies) is a digital agency of ten people in Abuja, Nigeria. It designs and builds websites, apps, brands, 3D, video and AI automation, and tests software for security problems. It works with clients anywhere.

- Contact: ${MAIL} or ${full("contact")}
- Reply time: within one business day
- How a project runs: ${STEPS.map(([a, b]) => `${a}: ${b}`).join(" ")}
- Typical website prices: marketing site $3,000 to $8,000; site with a content editor and blog $5,000 to $12,000; online shop or web product from $10,000. Every project gets a fixed price in writing.

## Services

${[...list, ...more].map((s) => `- [${s.name}](${full("service-" + s.slug)}): ${s.lede}`).join("\n")}

## Projects

${ordered(projects).map((p) => `- [${p.name}](${full("project-" + p.slug)}): ${p.intro} (${p.catLabel}, ${p.year})`).join("\n")}

## Journal

${posts.map((p) => `- [${p.title}](${full("journal/" + p.slug)}): ${p.excerpt}`).join("\n")}

## About

- [About R208 and its team](${full("about")}): ${people.map((p) => `${p.name.replace(/ “.*?”/, "")} (${p.role})`).join("; ")}

## Common questions

${[...ABOUT_FAQ, ...SERVICES_FAQ].map(([q, a]) => `### ${q}\n\n${a}`).join("\n\n")}
`;

  return { home, services: servicesPage, service: servicePage, projects: projectsPage, project: projectPage, about, contact, privacy, "pathways-privacy": pathwaysPrivacy, terms, status, missing, note, room, journal, post, llms };
}

/* Minimal, safe Markdown: the text is escaped first, then headings, bold, italic, code, lists and links are converted.
   No raw HTML passes through. */
export function markdown(md: string): string {
  const inline = (s: string) =>
    esc(s.replace(/\\([$*_#`\\-])/g, "$1"))
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[\s(])\*([^*\n]+)\*/g, "$1<em>$2</em>")
      .replace(/\[([^\]]+)\]\(((?:https?:\/\/|\/(?!\/)|mailto:)[^\s)]+)\)/g, '<a href="$2">$1</a>');
  const out: string[] = [];
  let para: string[] = [], list: { tag: string; items: string[] } | null = null, code: string[] | null = null;
  const end = () => {
    if (para.length) out.push(`<p>${inline(para.join(" "))}</p>`);
    if (list) out.push(`<${list.tag}>${list.items.map((i) => `<li>${inline(i)}</li>`).join("")}</${list.tag}>`);
    para = []; list = null;
  };
  for (const line of (md || "").replace(/\r\n/g, "\n").split("\n")) {
    const t = line.trim();
    if (t.startsWith("```")) {
      if (code) { out.push(`<pre><code>${esc(code.join("\n"))}</code></pre>`); code = null; } else { end(); code = []; }
      continue;
    }
    if (code) { code.push(line); continue; }
    const h = t.match(/^(#{1,3})\s+(.*)$/), li = t.match(/^(?:([-*])|\d+\.)\s+(.*)$/);
    if (!t) end();
    else if (h) { end(); const n = Math.min(3, h[1].length + (h[1].length === 1 ? 1 : 0)); out.push(`<h${n}>${inline(h[2])}</h${n}>`); }
    else if (li) { const tag = li[1] ? "ul" : "ol"; if (para.length || (list && list.tag !== tag)) end(); (list ||= { tag, items: [] }).items.push(li[2]); }
    else { if (list) end(); para.push(t); }
  }
  end();
  if (code) out.push(`<pre><code>${esc(code.join("\n"))}</code></pre>`);
  return out.join("\n");
}
