const { getPool } = require('./utils/db');
const { json, requireAuth, toRupees } = require('./utils/auth');

exports.handler = async (event) => {
  if (event.httpMethod !== 'GET') return json(405, { error: 'Method not allowed.' });

  const auth = requireAuth(event);
  if (auth.error) return auth.error;

  const pool = getPool();
  try {
    const result = await pool.query('SELECT username, wallet_address, balance FROM users WHERE id = $1', [auth.uid]);
    const user = result.rows[0];
    if (!user) return json(401, { error: 'Account no longer exists.' });

    return json(200, {
      username: user.username,
      wallet_address: user.wallet_address,
      balance: toRupees(user.balance)
    });
  } catch (err) {
    console.error(err);
    return json(500, { error: 'Something went wrong. Please try again.' });
  }
};
