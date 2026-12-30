# Plan and checklist

What the site has, what still needs somebody with access to an account, and what doesn't apply. Last gone through on 30 December 2026.

**Shape of the site:** public pages made on the server (Next.js on Vercel), one Postgres database (Neon), one admin panel behind one
password. Visitors have no accounts, nothing is sold, and no AI answers anybody. That is why some items below don't apply.

## In place

| Item | How |
| --- | --- |
| Core pages, clean addresses | `/services`, `/room` and so on. Old `.html` addresses lead to the new ones |
| 404 and error pages | On-brand 404; the admin has an error page of its own |
| Sitemap, SEO, AEO | `sitemap.xml`, `robots.txt`, `llms.txt`, structured data, one title and description per page |
| Caching and speed | Pages kept at Vercel's edge for a minute; the next page is fetched when a link is pointed at; 3D adapts to the device |
| Pictures and assets | WebP, sized to where they are used; the Room's models are packed and read off the main thread |
| Sign-in on every admin endpoint | Every `/api/admin/*` address refuses without a session; a test reads the list from the code, so a new one can't be missed |
| Two-step sign-in | Admin → Security (needs one setting, see below) |
| Sessions | End after 7 days, or with Sign out on one device or on all of them; only a hash is stored |
| Rate limits and bots | Sign-in 5 tries per 15 minutes; contact form 5 messages an hour per address and 100 in all; hidden trap field |
| Double sends | The same message within an hour is saved once, however often the button is pressed |
| Input checked on the server | Length, type and format, for the form and for everything in the admin |
| XSS, SQL injection, CSRF | Text is escaped, a strict Content Security Policy, only parameterized queries, writes from other sites refused |
| Guessing addresses (IDs) | Drafts and their files answer "not found" to visitors |
| Uploads | Checked by content, not name; 4 MB at most; SVG and HTML refused |
| Long lists | Messages come a page at a time |
| Names in any script, time zones | UTF-8 throughout; times are stored in UTC and shown in the reader's own time |
| Privacy policy, terms | `/privacy`, `/terms`. The IP address on a message is cleared after 30 days |
| Deleting someone's data | Admin → Enquiries → delete. The privacy page says how to ask |
| Cookies | One, for the admin's sign-in. Visitors get none, so no banner is needed |
| Status page | `/status`, fed by `/api/health` |
| Backups on demand | Admin → Security → download everything as one file |
| Automatic tests | Unit, API, browser (desktop and phone), speed limits per page: see `README.md` |
| CI | `.github/workflows/checks.yml`: every push. Lint, types, tests, a real database, package audit, secret finder |
| Alerts | `.github/workflows/live.yml`: looks at the live site every two hours, and GitHub emails when something is wrong |
| Accessibility | Keyboard, focus, labels, reduced motion, both themes; the 3D has a plain version |

## Needs somebody with the account

| Item | Where | Why |
| --- | --- | --- |
| Two-step sign-in | Admin → Security makes the key; add `ADMIN_TOTP_SECRET` in Vercel | One password guards everything |
| Spend cap and billing alerts | Vercel → Settings → Billing; Neon → Billing | A cap can only be set by the owner |
| Database history | Neon → Settings: how far back it can be restored | Automatic backups. The download in the admin is the second copy |
| Email for new messages | `RESEND_API_KEY`, `CONTACT_NOTIFY_EMAIL` in Vercel, and the domain verified at Resend | Until then messages only wait in the admin |
| Visitor counts | Switch on Web Analytics in Vercel, then `SITE_ANALYTICS=1` | No cookies involved |
| Test copy with a database | A second Neon branch, then `STAGING_DATABASE_URL` for Preview | Previews never use the live database; without this they show sample content |
| Next.js 16.4.6 | `npm install next@16.4.6` | Closes a known problem of moderate severity in the version in use |
| Vercel plan | Vercel → Billing | The free plan does not allow commercial use |

## Does not apply now, and when it would

| Item | When it would |
| --- | --- |
| Paywall, webhooks and their signatures | When something is sold on the site |
| Visitor accounts, password reset, email verification, account deletion | When clients get a sign-in |
| Row-level security, user A reading user B's data | With the same accounts. Today only the server talks to the database, for one admin |
| Prompt injection tests, evals | When an AI feature reads what visitors write |
| Translations | When there is a second language. The text sits in `src/site/content.ts`, ready to be split |

## Next

1. The first table's gaps: two-step sign-in, spend cap, email for messages.
2. Next.js 16.4.6.
3. An account for each person on the team instead of one shared password.
4. Uploaded files out of the database and into file storage, once there are more than a few dozen.
