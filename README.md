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
work on-device. No login needed. **Demo Admin** (no password) explores the
admin panel view.

## Features in this demo

- Table QR per table number (`?table=N` opens that table's menu)
- Guest phone menu with quantities and kitchen notes
- Kitchen board with order status flow
- WhatsApp confirmation link (wa.me) when a number is entered
- One-tap waiter call and bill (UPI / card shown as demo actions)
- Review routing: 4–5 stars → Google Reviews, 1–3 stars → private feedback
- Owner dashboard: orders today, sales today, waiter calls
- Interest form for restaurants (saved on-device + mailto handoff)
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
   `ADMIN_PASSWORD` to a fresh password chosen by the owner.
   Never put the password in code or chat.
3. Redeploy. The login checks the password server-side with a
   timing-safe compare and an HttpOnly cookie.

On GitHub Pages there is no login server, so the demo falls back to
Demo Admin mode and says so plainly.

## Tech

Single-file HTML/CSS/JS demo (`index.html`), QR images via api.qrserver.com,
no build step. Screenshots: `shot-desktop.png`, `shot-mobile.png`.

Built by Dipesh Karki (NovaFlow AI Solutions), Nepal — remote worldwide.
