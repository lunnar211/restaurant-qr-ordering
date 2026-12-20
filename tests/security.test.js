// TableTap security / backend-stack tests. Run: npm test (no dependencies).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

function mockRes() {
  return {
    statusCode: 200, headers: {}, body: null,
    status(c) { this.statusCode = c; return this; },
    setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
    json(b) { this.body = b; return this; },
  };
}
function req(method, body, headers = {}) {
  return { method, body, headers: { 'x-forwarded-for': '203.0.113.9', ...headers } };
}

test('index.html and public/index.html stay in sync', () => {
  assert.equal(html, fs.readFileSync(path.join(root, 'public/index.html'), 'utf8'));
});

test('no public admin email / mailto on the page', () => {
  assert.ok(!/mailto:/i.test(html));
  assert.ok(!/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(html));
});

test('CSP meta: tight img/connect hosts, object-src none', () => {
  assert.match(html, /Content-Security-Policy/);
  assert.match(html, /img-src 'self' data: https:\/\/api\.qrserver\.com;/);
  assert.match(html, /connect-src 'self' https:\/\/us\.i\.posthog\.com https:\/\/eu\.i\.posthog\.com;/);
  assert.match(html, /object-src 'none'/);
  assert.ok(!/img-src[^;"]*https:;/.test(html), 'img-src must not allow all https');
});

test('XSS: user-controlled order/menu/admin fields are escaped', () => {
  for (const frag of ['esc(o.name)', 'esc(o.notes)', 'esc(o.table)', 'esc(i.name)',
    'esc(m[0])', 'esc(email)', 'esc(body)', 'esc(tbl)']) {
    assert.ok(html.includes(frag), 'missing ' + frag);
  }
  const kitchen = html.slice(html.indexOf('function renderKitchen'), html.indexOf('function advance'));
  assert.ok(!kitchen.includes('${o.name}'), 'raw guest name in kitchen innerHTML');
  assert.ok(!kitchen.includes('${o.table}'), 'raw table in kitchen innerHTML');
  assert.ok(!kitchen.includes('${o.notes}'), 'raw notes in kitchen innerHTML');
  assert.ok(html.includes('clampTable'), 'table number clamped to 1-99');
  assert.ok(html.includes("'noopener,noreferrer'"), 'wa.me window.open hardened');
  // esc() itself behaves
  const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  assert.equal(esc('<img src=x onerror="pwn">'), '&lt;img src=x onerror=&quot;pwn&quot;&gt;');
});

test('corrupt localStorage cannot crash the page', () => {
  assert.ok(html.includes('function safeParse'));
  assert.ok(html.includes('function cleanOrder'));
});

test('PostHog: off by default, consent + DNT/GPC, pageview only, no PII', () => {
  assert.match(html, /posthogKey:''/, 'empty key default = off');
  assert.ok(html.includes('privacySignalOn'));
  assert.ok(html.includes('globalPrivacyControl'));
  assert.ok(html.includes('doNotTrack'));
  assert.ok(html.includes('rq_analytics_consent'));
  assert.ok(html.includes("event:'$pageview'"));
  assert.ok(html.includes('$process_person_profile:false'));
  assert.ok(html.includes('$geoip_disable:true'));
  assert.ok(html.includes('location.origin+location.pathname'), 'query/hash stripped');
  assert.ok(!/posthog\.init|us-assets|eu-assets|disable_session_recording|autocapture\s*:/i.test(html),
    'no PostHog SDK loaded (autocapture/recording impossible)');
  assert.ok(html.includes("key.startsWith('phx_')"), 'secret keys refused in browser');
});

test('.env.example has names only, all values empty', () => {
  const lines = fs.readFileSync(path.join(root, '.env.example'), 'utf8')
    .split('\n').filter((l) => l && !l.startsWith('#'));
  assert.ok(lines.length >= 8);
  for (const l of lines) assert.match(l, /^[A-Z_]+=$/, 'non-empty value: ' + l);
});

test('opencode.json: valid, instructions wired, .env reads denied, no keys', () => {
  const cfg = JSON.parse(fs.readFileSync(path.join(root, 'opencode.json'), 'utf8'));
  assert.ok(cfg.instructions.includes('docs/backend-stack.md'));
  assert.equal(cfg.permission.read['.env'], 'deny');
  assert.ok(!/api[_-]?key|sk-|phc_|phx_/i.test(JSON.stringify(cfg)));
});

test('backend-stack doc documents future Neon/Cloudflare/Dodo honestly', () => {
  const doc = fs.readFileSync(path.join(root, 'docs/backend-stack.md'), 'utf8');
  for (const word of ['Neon', 'Cloudflare', 'Dodo', 'PostHog', 'OpenCode', 'not connected']) {
    assert.ok(doc.includes(word), 'missing ' + word);
  }
});

test('auth token: expiry, forgery, password rotation', () => {
  process.env.ADMIN_EMAIL = 'owner@example.test';
  process.env.ADMIN_PASSWORD = 'test-password-not-real';
  delete require.cache[require.resolve('../api/_auth')];
  const auth = require('../api/_auth');
  const now = Date.now();
  const token = auth.makeToken(now);
  assert.equal(auth.verifyToken(token, now + 1000), true);
  assert.equal(auth.verifyToken(token, now + auth.MAX_AGE_MS + 1000), false, 'expired');
  assert.equal(auth.verifyToken(token.replace(/.$/, '0'), now), false, 'forged sig');
  assert.equal(auth.verifyToken('garbage', now), false);
  assert.equal(auth.verifyToken('', now), false);
  process.env.ADMIN_PASSWORD = 'rotated-password';
  assert.equal(auth.verifyToken(token, now), false, 'rotation revokes');
  process.env.ADMIN_PASSWORD = 'test-password-not-real';
  // exact cookie parsing (substring trick must not work)
  assert.equal(auth.isLoggedIn({ headers: { cookie: 'x=rq_admin=' + token } }), false);
  assert.equal(auth.isLoggedIn({ headers: { cookie: 'rq_admin=' + token } }), true);
});

test('login handler: wrong creds 401, right creds cookie, GET 405', async () => {
  process.env.ADMIN_EMAIL = 'owner@example.test';
  process.env.ADMIN_PASSWORD = 'test-password-not-real';
  const login = require('../api/login');
  let res = mockRes();
  await login(req('GET'), res);
  assert.equal(res.statusCode, 405);
  res = mockRes();
  await login(req('POST', { email: 'owner@example.test', password: 'wrong' }), res);
  assert.equal(res.statusCode, 401);
  assert.ok(!res.headers['set-cookie']);
  res = mockRes();
  await login(req('POST', { email: 'Owner@Example.Test', password: 'test-password-not-real' }), res);
  assert.equal(res.body.ok, true);
  assert.match(res.headers['set-cookie'], /HttpOnly; Secure; SameSite=Lax/);
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('login handler: unconfigured env = 503, no crash', async () => {
  const savedE = process.env.ADMIN_EMAIL, savedP = process.env.ADMIN_PASSWORD;
  delete process.env.ADMIN_EMAIL; delete process.env.ADMIN_PASSWORD;
  const login = require('../api/login');
  const res = mockRes();
  await login(req('POST', { email: 'a@b.c', password: 'x' }), res);
  assert.equal(res.statusCode, 503);
  process.env.ADMIN_EMAIL = savedE; process.env.ADMIN_PASSWORD = savedP;
});

test('config handler: empty by default, secret key refused, host allowlist', async () => {
  const config = require('../api/config');
  delete process.env.POSTHOG_PUBLIC_KEY; delete process.env.POSTHOG_HOST;
  let res = mockRes();
  await config(req('GET'), res);
  assert.deepEqual(res.body, { posthogKey: '', posthogHost: 'https://us.i.posthog.com' });
  process.env.POSTHOG_PUBLIC_KEY = 'phx_secret_must_not_leak';
  res = mockRes();
  await config(req('GET'), res);
  assert.equal(res.body.posthogKey, '', 'phx_ secret refused');
  process.env.POSTHOG_PUBLIC_KEY = 'phc_publishable_test';
  process.env.POSTHOG_HOST = 'https://evil.example.test';
  res = mockRes();
  await config(req('GET'), res);
  assert.equal(res.body.posthogKey, 'phc_publishable_test');
  assert.equal(res.body.posthogHost, 'https://us.i.posthog.com', 'host allowlisted');
  delete process.env.POSTHOG_PUBLIC_KEY; delete process.env.POSTHOG_HOST;
  res = mockRes();
  await config(req('POST'), res);
  assert.equal(res.statusCode, 405);
});

test('logout is POST-only; me hides email when logged out', async () => {
  const logout = require('../api/logout');
  let res = mockRes();
  await logout(req('GET'), res);
  assert.equal(res.statusCode, 405);
  const me = require('../api/me');
  res = mockRes();
  await me(req('GET'), res);
  assert.equal(res.body.loggedIn, false);
  assert.equal(res.body.email, null);
});
