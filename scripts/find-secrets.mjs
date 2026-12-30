/* Stops keys and passwords from being committed by accident. Reads every file git knows about.   node scripts/find-secrets.mjs */
import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";

const KINDS = {
  "a database address with its password": /postgres(?:ql)?:\/\/[^\s"'`:@/]+:([^\s"'`@]+)@(?!localhost|127\.0\.0\.1|ep-xxxx)[\w.-]+/g,
  "a Resend key": /\bre_[A-Za-z0-9]{8,}_[A-Za-z0-9]{16,}\b/g,
  "an OpenAI or Anthropic key": /\bsk-(?:ant-|proj-)?[A-Za-z0-9_-]{24,}/g,
  "a GitHub token": /\b(?:gh[pousr]_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{60,})\b/g,
  "a Vercel token": /\bvc[a-z]_[A-Za-z0-9]{24,}\b/g,
  "an AWS key": /\bAKIA[0-9A-Z]{16}\b/g,
  "a private key": /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g,
  "a filled-in setting": /^\s*(?:ADMIN_PASSWORD|ADMIN_TOTP_SECRET|RESEND_API_KEY)\s*=\s*"?(?!change-me|"|\s|\.\.\.|your|only-for)[^\s"]{8,}/gm,
};
const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8", maxBuffer: 1e8 }).split("\0").filter(Boolean);
let found = 0;
for (const f of files) {
  if (/(^|\/)\.env(?!\.example)/.test(f)) { console.log(`${f}: this file holds settings and must not be in git`); found++; continue; }
  if (/\.(?:webp|png|jpe?g|gif|avif|ico|mp4|webm|woff2?|ttf|otf|bin|wasm|zip|pdf|glb)$/i.test(f)) continue;
  let text; try { if (statSync(f).size > 8e6) continue; text = readFileSync(f, "utf8"); } catch { continue; }
  // the line is named, the secret itself is not printed
  for (const [kind, re] of Object.entries(KINDS)) for (const m of text.matchAll(re)) { console.log(`${f}:${text.slice(0, m.index).split("\n").length}: looks like ${kind}`); found++; }
}
console.log(found ? `${found} found` : `No secrets in ${files.length} files`);
process.exit(found ? 1 : 0);
