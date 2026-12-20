// Owner login (Vercel only). ADMIN_EMAIL / ADMIN_PASSWORD are env vars set
// by the owner in Vercel; they are never in this repo or in chat.
const { COOKIE, adminEmail, configured, safeEqual, makeToken, noStore } = require('./_auth');

// Best-effort per-instance throttle (serverless instances are ephemeral).
// Real rate limiting belongs at the edge (e.g. Cloudflare/Vercel WAF) —
// see docs/backend-stack.md.
const failures = new Map(); // ip -> {count, until}
const MAX_FAILURES = 10;
const WINDOW_MS = 10 * 60 * 1000;

function clientIp(req) {
  const fwd = String((req.headers && req.headers['x-forwarded-for']) || '');
  return fwd.split(',')[0].trim() || 'unknown';
}

module.exports = async (req, res) => {
  noStore(res);
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!configured()) {
    return res.status(503).json({ error: 'Admin login not set up yet. Owner: add ADMIN_EMAIL and ADMIN_PASSWORD in Vercel Environment Variables, then redeploy.' });
  }
  const ip = clientIp(req);
  const now = Date.now();
  const rec = failures.get(ip);
  if (rec && rec.until > now && rec.count >= MAX_FAILURES) {
    return res.status(429).json({ error: 'Too many failed logins. Try again later.' });
  }
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const email = String(body.email || '').slice(0, 254).trim().toLowerCase();
  const password = String(body.password || '').slice(0, 1024);
  const okEmail = safeEqual(email, adminEmail());
  const okPass = safeEqual(password, process.env.ADMIN_PASSWORD);
  if (!okEmail || !okPass) {
    const next = rec && rec.until > now ? rec : { count: 0, until: now + WINDOW_MS };
    next.count += 1;
    failures.set(ip, next);
    return res.status(401).json({ error: 'Wrong email or password' });
  }
  failures.delete(ip);
  res.setHeader('Set-Cookie', COOKIE + '=' + makeToken() + '; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=86400');
  return res.json({ ok: true, email: adminEmail() });
};
