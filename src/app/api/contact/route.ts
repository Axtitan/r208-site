import { db } from "@/db";
import { enquiries } from "@/db/schema";
import { getContent, html } from "@/lib/pages";
import { claim, clientIp, deleteEvents, hit, rateKey, tidy } from "@/lib/rate-limit";
import { clean } from "@/lib/text";
import { createHash } from "node:crypto";
import { after } from "next/server";

export const dynamic = "force-dynamic";

const PER_IP_PER_HOUR = 5;
const SITE_WIDE_PER_HOUR = 100;

const LIMITS = { name: 120, email: 200, company: 160, service: 80, budget: 40, message: 5000 };

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const field = (body: Record<string, unknown>, key: keyof typeof LIMITS) => clean(body[key], LIMITS[key], key === "message");

/* Bigger than any real message: the limits above come to about 6,000 characters. */
const MAX_BODY = 64 * 1024;

/* The page sends JSON. Without JavaScript the browser sends the form itself, and then the answer has to be a page. */
async function read(req: Request): Promise<Record<string, unknown> | null> {
  if (Number(req.headers.get("content-length") || 0) > MAX_BODY) return null;
  const type = req.headers.get("content-type") || "";
  try {
    if (type.includes("application/json")) {
      const text = await req.text();
      const body = text.length <= MAX_BODY ? JSON.parse(text) : null;
      return body && typeof body === "object" && !Array.isArray(body) ? body : null;
    }
    if (type.includes("form")) {
      const form = await req.formData();
      return { ...Object.fromEntries(form), service: form.getAll("service").filter((s) => typeof s === "string").join(", ") };
    }
  } catch {
    /* not something we can read */
  }
  return null;
}

/* Emails the owner about a new enquiry via Resend (https://resend.com), if
   configured. Plain text only, so nothing a visitor types is rendered as HTML.
   Best effort: the enquiry is already saved, so a failed email loses nothing. */
async function notify(e: {
  name: string;
  email: string;
  company: string;
  service: string;
  budget: string;
  message: string;
}): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_NOTIFY_EMAIL;
  if (!key || !to) return;
  const from = process.env.CONTACT_FROM_EMAIL || "R208 Website <onboarding@resend.dev>";
  const text = [
    `Name: ${e.name}`,
    `Email: ${e.email}`,
    `Company: ${e.company || "-"}`,
    `Service: ${e.service || "-"}`,
    `Budget: ${e.budget || "-"}`,
    "",
    e.message,
    "",
    "— Also saved in the CMS under Enquiries.",
  ].join("\n");
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: e.email,
        subject: `New enquiry: ${e.name}`,
        text,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error("[r208] Enquiry email failed:", res.status, await res.text());
  } catch (err) {
    console.error("[r208] Enquiry email failed:", err);
  }
}

export async function POST(req: Request) {
  const page = !(req.headers.get("content-type") || "").includes("application/json");
  const answer = async (status: number, error?: string) => {
    if (!page) return Response.json(error ? { error } : { ok: true }, { status, headers: { "cache-control": "no-store" } });
    const { note } = (await getContent()).site;
    return html(error ? note("Your message did not send", error) : note("Message sent", "We will reply within one business day."), { ok: false, status });
  };

  const body = await read(req);
  if (!body) return answer(400, "Invalid request.");

  // Honeypot: a field hidden from people that bots tend to fill in.
  // Pretend it worked so the bot moves on.
  if (typeof body.website === "string" && body.website.trim() !== "") return answer(200);

  const e = {
    name: field(body, "name"),
    email: field(body, "email"),
    company: field(body, "company"),
    service: field(body, "service"),
    budget: field(body, "budget"),
    message: field(body, "message"),
  };
  if (!e.name || !EMAIL_RE.test(e.email) || !e.message) return answer(400, "Please fill in your name, a valid email and a message.");

  const ip = clientIp(req);
  let ticket = 0;
  try {
    const perIp = await hit("contact", rateKey(ip), 60);
    if (perIp.count > PER_IP_PER_HOUR) return answer(429, "Too many messages from your connection. Please email us directly.");
    const siteWide = await hit("contact-all", "*", 60);
    if (siteWide.count > SITE_WIDE_PER_HOUR) return answer(429, "We're receiving a lot of messages right now. Please email us directly.");

    // The same message twice (a double click, a retry after a dropped connection) is kept and emailed once.
    const same = await claim("contact-same", createHash("sha256").update(JSON.stringify(e)).digest("hex"), 60);
    if (!same.first) return answer(200);
    ticket = same.id;
    await db.insert(enquiries).values({ ...e, ip });
  } catch (err) {
    console.error("[r208] Saving enquiry failed:", err);
    // Let the visitor try again: a message that was not saved must not count as already sent.
    if (ticket) await deleteEvents([ticket]).catch(() => {});
    return answer(503, "Something went wrong on our side. Please email us directly.");
  }

  // The visitor doesn't wait for any of this.
  after(async () => {
    await notify(e);
    await tidy().catch((err) => console.error("[r208] Tidying up failed:", err));
  });
  return answer(200);
}
