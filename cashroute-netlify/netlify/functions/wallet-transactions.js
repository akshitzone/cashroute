const { getPool } = require('./utils/db');
const { json, requireAuth, toRupees } = require('./utils/auth');

exports.handler = async (event) => {
  if (event.httpMethod !== 'GET') return json(405, { error: 'Method not allowed.' });

  const auth = requireAuth(event);
  if (auth.error) return auth.error;

  const pool = getPool();
  try {
    const result = await pool.query(
      `SELECT * FROM transactions
       WHERE from_user_id = $1 OR to_user_id = $1
       ORDER BY created_at DESC, id DESC
       LIMIT 200`,
      [auth.uid]
    );

    const transactions = result.rows.map(r => ({
      id: r.id,
      direction: r.from_user_id === auth.uid ? 'sent' : 'received',
      counterparty: r.from_user_id === auth.uid ? r.to_username : r.from_username,
      counterparty_address: r.from_user_id === auth.uid ? r.to_address : r.from_address,
      amount: toRupees(r.amount),
      timestamp: r.created_at
    }));

    return json(200, { transactions });
  } catch (err) {
    console.error(err);
    return json(500, { error: 'Something went wrong. Please try again.' });
  }
};
