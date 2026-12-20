const { adminEmail, configured, isLoggedIn, noStore } = require('./_auth');

module.exports = async (req, res) => {
  noStore(res);
  if (req.method !== 'GET') return res.status(405).json({ error: 'GET only' });
  if (!configured()) return res.json({ loggedIn: false, configured: false });
  const loggedIn = isLoggedIn(req);
  return res.json({ loggedIn, configured: true, email: loggedIn ? adminEmail() : null });
};
