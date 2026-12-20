# TableTap backend stack — status and wiring

Honest status first: the public demo is a **static page on GitHub Pages**
with data in the visitor's browser (`localStorage`). The stack below is
wired **env-gated**: with no environment variables set, nothing extra runs,
no network call is made, and no secret exists anywhere in this repo.
Items marked *future* are documented, not connected.

| Piece | Status | Where it runs |
| --- | --- | --- |
| Static demo (`index.html`, `public/index.html` — keep in sync) | **Live** | GitHub Pages |
| Owner login API (`api/login.js`, `api/me.js`, `api/logout.js`) | Code ready, **off until env set** | Vercel only |
| Public config API (`api/config.js`) | Code ready, returns empty key by default | Vercel only |
| PostHog analytics | Code ready, **off (empty key)** | Browser, after consent |
| Neon (Postgres) | *Future — not connected, no driver, no `DATABASE_URL`* | Server only |
| Cloudflare (DNS / Pages / Workers / WAF) | *Future — not connected* | Edge |
| Dodo Payments | *Future — not connected, no checkout, no webhook* | Server only |
| OpenCode (`opencode.json`) | Dev tool config only, no runtime | Developer's machine |

## Environment variables

Names only — real values live in Vercel/Cloudflare secret settings, set by
the owner's own hands, never in code, chat, or this repo. `.env.example`
lists the same names with empty values.

| Name | Secret? | Used by | Status |
| --- | --- | --- | --- |
| `ADMIN_EMAIL` | Private | `api/login.js` | Not set (login returns 503) |
| `ADMIN_PASSWORD` | **Secret** | `api/login.js` | Not set |
| `POSTHOG_PUBLIC_KEY` | Publishable (`phc_…` project token) | `api/config.js` → browser | Empty = analytics off |
| `POSTHOG_HOST` | Public | `api/config.js` | Empty = `https://us.i.posthog.com` |
| `DATABASE_URL` | **Secret** | Neon (future) | Not set |
| `CLOUDFLARE_API_TOKEN` | **Secret** | Cloudflare (future) | Not set |
| `DODO_PAYMENTS_API_KEY` | **Secret** | Dodo (future) | Not set |
| `DODO_WEBHOOK_SECRET` | **Secret** | Dodo webhook (future) | Not set |

## PostHog (integrated, off by default)

Privacy-safe pageview only, deliberately **without the PostHog SDK**:

- Empty key (the default) → no consent banner, no request, nothing loaded.
- With a key configured, a consent banner appears first; declining stores
  the choice and sends nothing. Do-Not-Track and Global Privacy Control
  signals are honoured before any banner or request.
- On consent, one `$pageview` event is POSTed to
  `https://us.i.posthog.com/i/v0/e/` (or the EU host). No autocapture, no
  session recording, no clicks/inputs — there is no SDK to do any of that.
- No PII: URL is origin + path only (query/hash stripped, so table numbers
  and form data never leave), no name/phone/order data, referrer suppressed,
  `$process_person_profile: false` (no person profile),
  `$geoip_disable: true`, and the distinct ID is a random per-session UUID
  kept in `sessionStorage` only.
- A secret key (`phx_…` / `phs_…`) is refused in both `api/config.js` and
  the browser code — only the publishable project token may be used.

Enable it (owner taps):

1. Create a PostHog project; copy its **project token** (`phc_…`).
2. Vercel route: set `POSTHOG_PUBLIC_KEY` (and `POSTHOG_HOST` for EU) in
   Vercel → Settings → Environment Variables, redeploy. `/api/config`
   serves it to the page.
3. GitHub Pages route (no env support): paste the same publishable token
   into `ANALYTICS.posthogKey` in `index.html` **and** `public/index.html`.
   It is visible in page source by design; that is normal for a project
   token and is why secret keys are refused.
4. Open the page, accept the banner, confirm one `$pageview` in PostHog.

## Owner login (Vercel)

`api/login.js` checks `ADMIN_EMAIL` / `ADMIN_PASSWORD` server-side with
timing-safe compares, throttles repeated failures per instance, and sets an
`HttpOnly; Secure; SameSite=Lax` cookie whose token carries a 24-hour
expiry (changing `ADMIN_PASSWORD` revokes every session). `api/me.js`
verifies the exact cookie; `api/logout.js` is POST-only. All API responses
are `Cache-Control: no-store`. The admin email is never printed on the
public page. The PIN-gated Demo Admin on GitHub Pages is a demo gate for
on-device demo data only — it is not real security, and the page says so.

`vercel.json` adds the response headers GitHub Pages cannot set (CSP with
`frame-ancestors 'none'`, `X-Frame-Options`, `nosniff`, referrer and
permissions policies, HSTS). On Pages the page carries the same CSP as a
`<meta>` tag, minus `frame-ancestors`, which meta CSP cannot express.

## Neon — future database (not connected)

When orders must sync across devices (guest phone → kitchen screen), Neon
Postgres is the planned store. Nothing is installed or connected yet.

- `DATABASE_URL` (pooled connection string) goes in server env only —
  never in browser code; the browser talks to API routes, not the database.
- Planned tables: `restaurants`, `tables`, `menu_items`, `orders`,
  `order_items`, `interest_leads`, each row scoped by `restaurant_id`
  (tenant isolation checked on every query).
- Owner taps when ready: create Neon project, add `DATABASE_URL` to
  Vercel, approve schema/migration plan before any data moves.

## Cloudflare — future edge (not connected)

Planned uses, in order: custom domain + DNS, WAF/rate-limit rule on
`/api/login` (the real brute-force protection; the in-code throttle is
best-effort per serverless instance), Turnstile on the interest form if
spam appears, and optionally Pages/Workers hosting if the demo outgrows
GitHub Pages. No Cloudflare account, zone, or token is configured in this
repo; `CLOUDFLARE_API_TOKEN` stays empty until the owner creates one with
least-privilege scope.

## Dodo Payments — future billing (not connected)

Planned for the founding offer ($149 setup + $29/month) once a restaurant
says yes. Nothing is wired: no checkout link, no webhook endpoint, no keys.

- `DODO_PAYMENTS_API_KEY` and `DODO_WEBHOOK_SECRET` are server-only env
  vars; card data never touches this codebase (hosted checkout only).
- Before live mode: test-mode checkout, webhook signature verification,
  idempotency on subscription events, and the owner's payout/KYC check for
  receiving money from Nepal. Do not enable live payments before an actual
  signed-up restaurant exists.

## OpenCode (dev tool only)

`opencode.json` points OpenCode at `README.md` and this file as project
instructions and sets guardrails: reading `.env*` / key files is denied,
destructive shell commands are denied or ask-first, `git push` asks.
It contains no model pin and no keys — the owner connects their own
provider inside OpenCode (`/connect`) or via environment variables outside
this repo. OpenCode is not part of the deployed product.

## Tests

`npm test` (Node's built-in runner, no dependencies) covers the auth token
expiry/forgery checks, login/config/logout handlers, the empty-by-default
analytics gate, XSS escaping in menu/order rendering, CSP/host allowlists,
no public admin email, and `index.html` ≡ `public/index.html` sync.
