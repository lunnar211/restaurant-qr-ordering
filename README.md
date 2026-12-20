# TableTap QR — Restaurant QR Ordering

**Live demo:** https://lunnar211.github.io/restaurant-qr-ordering/

Scan. Order. Eat. No waiting for a waiter.

TableTap lets a guest scan a table QR code, open the menu on their phone,
send the order straight to the kitchen with notes, get a WhatsApp
confirmation, call the waiter with one tap, ask for the bill, and leave a
review — happy guests are routed to Google Reviews, unhappy guests tell the
owner privately first.

## Try the demo

Open the live demo and place a demo order on the guest phone (Table 7).
The order appears on the Kitchen Board (New → Cooking → Ready → Served),
the Owner Dashboard updates, and the waiter-call / bill / review flows all
work on-device. No login needed for the customer demo.

**Demo Admin PIN: `2468`** — enter it under Owner Login → Demo Admin PIN
to explore the admin panel view. This PIN is documented here in the repo
README only, not on the public demo page. It is a demo gate, not real
security: the panel only exports/clears demo data stored on your own
device. Real owner login is the Vercel setup below.

## Features in this demo

- Table QR per table number (`?table=N` opens that table's menu)
- Guest phone menu with quantities and kitchen notes
- Kitchen board with order status flow
- WhatsApp confirmation link (wa.me) when a number is entered
- One-tap waiter call and bill (UPI / card shown as demo actions)
- Review routing: 4–5 stars → Google Reviews, 1–3 stars → private feedback
- Owner dashboard: orders today, sales today, waiter calls
- Interest form for restaurants (saved on-device + copyable summary;
  no admin email is shown on the public page — reply to the proposal
  email/message with the copied details)
- Owner login UI; real login activates on Vercel (see below)

## Founding offer

First 25 US restaurants: **$149 setup + $29/month, no commission.**
Reply to the proposal email or use the interest form on the demo page.

## Honest demo limits

This is a front-end demo. Orders, interest entries and dashboard numbers
are stored in the visitor's browser (localStorage) only — there is no
shared database yet, so the kitchen board does not sync across devices.
WhatsApp/UPI/card are demo links. A live restaurant setup connects the
real database, the restaurant's WhatsApp/payment accounts, and its menu.

## Real owner login (Vercel)

The `api/` folder contains the login endpoints for a Vercel deployment.
To activate real owner login:

1. Import this repo into Vercel.
2. In Vercel → Project → Settings → Environment Variables, set
   `ADMIN_EMAIL` to the owner email and `ADMIN_PASSWORD` to a fresh
   password chosen by the owner. Neither is hard-coded in this repo.
   Never put the password in code or chat.
3. Redeploy. The login checks the password server-side with a
   timing-safe compare and an HttpOnly cookie.

On GitHub Pages there is no login server, so real owner login cannot
work there; only the PIN-gated Demo Admin (above) opens the demo panel,
and the page says so plainly.

## Security headers on GitHub Pages (honest limit)

GitHub Pages does not let a repo set HTTP response headers, so
`X-Frame-Options` / `frame-ancestors`, `X-Content-Type-Options`, HSTS
and similar headers cannot be added there. What the page does carry is
a `<meta http-equiv="Content-Security-Policy">` (inline script/style
allowed because this is a single-file demo; images may load over HTTPS
for the QR code; connections are same-origin only; `object-src 'none'`)
and `<meta name="referrer" content="strict-origin-when-cross-origin">`.
Full response headers need a host that supports them (e.g. Vercel).

## Backend stack (env-gated, off by default)

PostHog privacy-safe pageview analytics is integrated but **off** (empty
key = no banner, no network; consent + Do-Not-Track honoured, no
autocapture/recording/PII). Neon (database), Cloudflare (edge) and Dodo
Payments (billing) are documented future steps, not connected. OpenCode
dev config is in `opencode.json`. Full status, env-var table and owner
enable steps: [`docs/backend-stack.md`](docs/backend-stack.md).
Tests: `npm test` (no dependencies).

## Tech

Single-file HTML/CSS/JS demo (`index.html`, mirrored at
`public/index.html` — keep in sync), QR images via api.qrserver.com,
no build step. Screenshots: `shot-desktop.png`, `shot-mobile.png`.

Built by Dipesh Karki (NovaFlow AI Solutions), Nepal — remote worldwide.
