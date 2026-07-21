const { getPool } = require('./utils/db');
const { json, requireAuth } = require('./utils/auth');

exports.handler = async (event) => {
  if (event.httpMethod !== 'GET') return json(405, { error: 'Method not allowed.' });

  const auth = requireAuth(event);
  if (auth.error) return auth.error;

  const addr = (event.queryStringParameters && event.queryStringParameters.address || '').trim();
  if (!addr) return json(400, { error: 'Address is required.' });

  const pool = getPool();
  try {
    const result = await pool.query('SELECT username, wallet_address FROM users WHERE wallet_address = $1', [addr]);
    const recipient = result.rows[0];
    if (!recipient) return json(404, { error: 'No account found with that wallet address.' });

    const me = await pool.query('SELECT wallet_address FROM users WHERE id = $1', [auth.uid]);
    if (me.rows[0] && me.rows[0].wallet_address === recipient.wallet_address) {
      return json(400, { error: "That's your own wallet address." });
    }

    return json(200, { username: recipient.username, wallet_address: recipient.wallet_address });
  } catch (err) {
    console.error(err);
    return json(500, { error: 'Something went wrong. Please try again.' });
  }
};
