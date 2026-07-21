const bcrypt = require('bcryptjs');
const { getPool } = require('./utils/db');
const { json, signToken, toRupees, parseBody } = require('./utils/auth');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed.' });

  const { username, password } = parseBody(event);
  if (!username || !password) return json(400, { error: 'Username and password are required.' });

  const cleanUsername = username.trim().toLowerCase();
  const pool = getPool();

  try {
    const result = await pool.query('SELECT * FROM users WHERE username = $1', [cleanUsername]);
    const user = result.rows[0];
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      return json(401, { error: 'Incorrect username or password.' });
    }

    const token = signToken(user);
    return json(200, {
      token,
      user: { username: user.username, wallet_address: user.wallet_address, balance: toRupees(user.balance) }
    });
  } catch (err) {
    console.error(err);
    return json(500, { error: 'Something went wrong. Please try again.' });
  }
};
