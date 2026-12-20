// Shared owner-auth helpers (Vercel only). Underscore prefix = not a route.
// Secrets come only from environment variables; nothing is hard-coded.
const crypto = require('crypto');

const COOKIE = 'rq_admin';
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

function adminEmail() {
  return String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
}
function configured() {
  return Boolean(adminEmail() && process.env.ADMIN_PASSWORD);
}
function sha256(value) {
  return crypto.createHash('sha256').update(String(value)).digest();
}
function safeEqual(a, b) {
  return crypto.timingSafeEqual(sha256(a), sha256(b));
}
function sign(exp) {
  return crypto
    .createHmac('sha256', process.env.ADMIN_PASSWORD)
    .update(COOKIE + '.' + adminEmail() + '.' + exp)
    .digest('hex');
}
// Token carries its own expiry, so a copied cookie stops working after 24h
// even if the browser ignores Max-Age. Changing ADMIN_PASSWORD revokes all.
function makeToken(now = Date.now()) {
  const exp = now + MAX_AGE_MS;
  return exp + '.' + sign(exp);
}
function verifyToken(token, now = Date.now()) {
  if (!configured() || typeof token !== 'string') return false;
  const dot = token.indexOf('.');
  if (dot < 1) return false;
  const exp = Number(token.slice(0, dot));
  const sig = token.slice(dot + 1);
  if (!Number.isFinite(exp) || exp <= now || exp > now + MAX_AGE_MS + 60000) return false;
  const expected = sign(exp);
  if (sig.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
}
function parseCookies(header) {
  const out = {};
  for (const part of String(header || '').split(';')) {
    const eq = part.indexOf('=');
    if (eq < 1) continue;
    out[part.slice(0, eq).trim()] = part.slice(eq + 1).trim();
  }
  return out;
}
function isLoggedIn(req) {
  return verifyToken(parseCookies(req.headers && req.headers.cookie)[COOKIE]);
}
function noStore(res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
}
module.exports = { COOKIE, MAX_AGE_MS, adminEmail, configured, safeEqual, makeToken, verifyToken, parseCookies, isLoggedIn, noStore };
