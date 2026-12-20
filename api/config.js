// Public runtime config (Vercel only). Returns ONLY the publishable PostHog
// project token (phc_...) so analytics can be env-gated without a build step.
// Empty env = analytics off. Secret keys (phx_/phs_) are refused, and no
// other environment variable is ever exposed here.
const { noStore } = require('./_auth');

const HOSTS = ['https://us.i.posthog.com', 'https://eu.i.posthog.com'];

module.exports = async (req, res) => {
  noStore(res);
  if (req.method !== 'GET') return res.status(405).json({ error: 'GET only' });
  let key = String(process.env.POSTHOG_PUBLIC_KEY || '').trim();
  if (key.startsWith('phx_') || key.startsWith('phs_')) key = '';
  const host = String(process.env.POSTHOG_HOST || '').trim();
  return res.json({
    posthogKey: key,
    posthogHost: HOSTS.includes(host) ? host : HOSTS[0],
  });
};
