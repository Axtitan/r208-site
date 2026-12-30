import { NextResponse } from "next/server";
import { MIN_PASSWORD_LENGTH, adminPassword, checkPassword, createSession, sessionCookie } from "@/lib/auth";
import { claim, clearKey, clientIp, deleteEvents, hit, rateKey, tidy } from "@/lib/rate-limit";
import { matchCode, totpKey } from "@/lib/totp";

export const dynamic = "force-dynamic";

const PER_IP_WINDOW_MINUTES = 15;
const PER_IP_MAX = 5;
/* A site-wide ceiling on password checks, so many IPs together (a botnet)
   still can't make more than ~60 guesses an hour. */
const SITE_WIDE_MAX_PER_HOUR = 60;

export async function POST(req: Request) {
  const key = rateKey(clientIp(req));

  // Fail closed: if attempts can't be counted, nobody gets to guess.
  let siteWideEventId = 0;
  try {
    const perIp = await hit("login", key, PER_IP_WINDOW_MINUTES);
    if (perIp.count > PER_IP_MAX) {
      return NextResponse.json(
        {
          error: `Too many failed attempts. Try again in about ${PER_IP_WINDOW_MINUTES} minutes.`,
        },
        { status: 429 }
      );
    }
    // Only attempts that pass the per-IP check count site-wide, so one
    // hammering IP can't lock everyone else out.
    const siteWide = await hit("login-all", "*", 60);
    siteWideEventId = siteWide.id;
    if (siteWide.count > SITE_WIDE_MAX_PER_HOUR) {
      return NextResponse.json(
        { error: "Login is temporarily locked after too many attempts. Try again later." },
        { status: 429 }
      );
    }
  } catch {
    return NextResponse.json(
      { error: "Login is temporarily unavailable. Try again in a minute." },
      { status: 503 }
    );
  }

  try {
    adminPassword();
  } catch {
    return NextResponse.json(
      {
        error: `Server misconfigured: ADMIN_PASSWORD must be set (min ${MIN_PASSWORD_LENGTH} characters).`,
      },
      { status: 500 }
    );
  }

  const totp = totpKey();
  if (totp.state === "broken") {
    return NextResponse.json({ error: "Server misconfigured: ADMIN_TOTP_SECRET is not a valid key." }, { status: 500 });
  }

  const body = ((await req.json().catch(() => null)) || {}) as { password?: unknown; code?: unknown };
  const password = typeof body.password === "string" ? body.password.slice(0, 1024) : "";

  if (!password || !checkPassword(password)) {
    return NextResponse.json({ error: "Wrong password." }, { status: 401 });
  }

  // The second step is only mentioned to somebody who knows the password. Every try counts towards the same limits.
  if (totp.state === "on") {
    const code = typeof body.code === "string" ? body.code.slice(0, 20) : "";
    if (!code) {
      return NextResponse.json({ error: "Enter the 6-digit code from your authenticator app.", code: true }, { status: 401 });
    }
    const step = matchCode(totp.key, code);
    // A code works once, so one that was seen over a shoulder is no use.
    const fresh = step > 0 && (await claim("totp", String(step), 10).then((c) => c.first, () => false));
    if (!fresh) {
      return NextResponse.json({ error: "That code is wrong or was already used. Wait for the next one.", code: true }, { status: 401 });
    }
  }

  let session: Awaited<ReturnType<typeof createSession>>;
  try {
    // A good login clears this IP's failures and doesn't use up the site-wide budget.
    await clearKey("login", key);
    await deleteEvents([siteWideEventId]);
    await tidy();
    session = await createSession();
  } catch {
    return NextResponse.json(
      { error: "Login is temporarily unavailable. Try again in a minute." },
      { status: 503 }
    );
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(sessionCookie(session.token, session.expiresAt));
  return res;
}
