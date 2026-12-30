import type { NextConfig } from "next";
import { createHash } from "crypto";
import { readFileSync } from "fs";
import path from "path";

/* The site's own pages have no inline scripts. The 3D Room has one small one, whose hash is worked out at build time. */
function roomScriptHashes(): string[] {
  // Browsers hash script text after the HTML parser turns CRLF into LF, so normalise first.
  const src = readFileSync(path.join(process.cwd(), "public", "room-3d.html"), "utf8").replace(/\r\n?/g, "\n");
  return [...src.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash("sha256").update(m[1], "utf8").digest("base64")}'`);
}

function csp(scriptSrc: string[], framedBy = "'none'"): string {
  return [
    "default-src 'self'",
    `script-src ${scriptSrc.join(" ")}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "media-src 'self' https:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    `frame-ancestors ${framedBy}`,
    "upgrade-insecure-requests",
  ].join("; ");
}

const isProd = process.env.NODE_ENV === "production";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Pictures are already the right size. This also closes /_next/image, which anyone could otherwise keep busy at our cost.
  images: { unoptimized: true },
  async redirects() {
    return [
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/room-208.html", destination: "/room", permanent: true },
      { source: "/p/:slug", destination: "/project-:slug", permanent: true },
    ];
  },

  /* App previews: /try/<name> in a phone frame, /open/<name> by itself. */
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/try/:name([a-z0-9-]+)", destination: "/previews/phone.html" },
        { source: "/open/:name([a-z0-9-]+)", destination: "/previews/:name/index.html" },
      ],
      afterFiles: [],
      fallback: [],
    };
  },

  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // CSP only in production: `next dev` needs eval and websockets.
      ...(isProd
        ? [
            {
              // Public site: only our own files run, nothing inline.
              // (Uploaded files at /api/files set their own, stricter, sandbox
              // policy — a config header here would replace it.)
              source: "/((?!api/files/).*)",
              headers: [{ key: "Content-Security-Policy", value: csp(["'self'"]) }],
            },
            {
              // The admin panel is a React app whose framework emits inline
              // scripts; React escapes all content it renders.
              source: "/admin/:path*",
              headers: [
                { key: "Content-Security-Policy", value: csp(["'self'", "'unsafe-inline'"]) },
              ],
            },
          ]
        : []),
      ...["/previews/:path*", "/try/:path*", "/open/:path*"].map((source) => ({
        // App previews (static builds in public/previews) are the one thing
        // our own pages may frame. Listed after the site-wide rules so these
        // values win. WebAssembly is allowed here only (Flutter's renderer).
        source,
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Robots-Tag", value: "noindex" },
          ...(isProd
            ? [
                {
                  key: "Content-Security-Policy",
                  value: [
                    "default-src 'self'",
                    "script-src 'self' 'wasm-unsafe-eval'",
                    "style-src 'self' 'unsafe-inline'",
                    "font-src 'self' data: https://fonts.gstatic.com",
                    "img-src 'self' data: blob:",
                    "connect-src 'self' https://fonts.gstatic.com",
                    "worker-src 'self' blob:",
                    "object-src 'none'",
                    "base-uri 'self'",
                    "form-action 'none'",
                    "frame-ancestors 'self'",
                  ].join("; "),
                },
              ]
            : []),
        ],
      })),
      {
        // The admin panel and its API must never appear in search results.
        source: "/admin/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/api/admin/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        // The 3D Room is shown inside our own Room page, and only there.
        source: "/room-3d.html",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Robots-Tag", value: "noindex" },
          ...(isProd ? [{ key: "Content-Security-Policy", value: csp(["'self'", ...roomScriptHashes()], "'self'") }] : []),
        ],
      },
      // Pictures and models: kept for a day, then checked again in the background.
      ...["/site/:path+", "/room/:path+", "/assets/projects/:path+"].map((source) => ({
        source,
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      })),
      {
        // The Room's code has no version in its address, so it is checked every time.
        source: "/room/:dir(js)/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=0, must-revalidate" }],
      },
      {
        // Code and styles carry the release in their address (?v=…) and never change under it.
        source: "/site/:file",
        has: [{ type: "query" as const, key: "v" }],
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
};

export default nextConfig;
