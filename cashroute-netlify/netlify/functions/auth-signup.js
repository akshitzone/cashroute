const bcrypt = require('bcryptjs');
const { getPool } = require('./utils/db');
const { json, signToken, generateWalletAddress, toRupees, STARTING_BALANCE_PAISE, parseBody } = require('./utils/auth');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed.' });

  const { username, password, pin } = parseBody(event);

  if (!username || typeof username !== 'string' || username.trim().length < 3) {
    return json(400, { error: 'Username must be at least 3 characters.' });
  }
  if (!password || password.length < 6) {
    return json(400, { error: 'Password must be at least 6 characters.' });
  }
  if (!pin || !/^\d{4,6}$/.test(pin)) {
    return json(400, { error: 'Passkey must be a 4–6 digit number.' });
  }

  const cleanUsername = username.trim().toLowerCase();
  const pool = getPool();

  try {
    const existing = await pool.query('SELECT id FROM users WHERE username = $1', [cleanUsername]);
    if (existing.rows.length) return json(409, { error: 'That username is already taken.' });

    let walletAddress = generateWalletAddress();
    let clash = await pool.query('SELECT id FROM users WHERE wallet_address = $1', [walletAddress]);
    while (clash.rows.length) {
      walletAddress = generateWalletAddress();
      clash = await pool.query('SELECT id FROM users WHERE wallet_address = $1', [walletAddress]);
    }

    const passwordHash = bcrypt.hashSync(password, 10);
    const pinHash = bcrypt.hashSync(pin, 10);

    const insert = await pool.query(
      `INSERT INTO users (username, password_hash, pin_hash, wallet_address, balance)
       VALUES ($1, $2, $3, $4, $5) RETURNING id, username, wallet_address, balance`,
      [cleanUsername, passwordHash, pinHash, walletAddress, STARTING_BALANCE_PAISE]
    );

    const user = insert.rows[0];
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
