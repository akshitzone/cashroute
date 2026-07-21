const bcrypt = require('bcryptjs');
const { getPool } = require('./utils/db');
const { json, requireAuth, toRupees, toPaise, parseBody } = require('./utils/auth');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed.' });

  const auth = requireAuth(event);
  if (auth.error) return auth.error;

  const { to_address, amount, pin } = parseBody(event);

  if (!to_address || typeof to_address !== 'string') {
    return json(400, { error: 'Recipient wallet address is required.' });
  }
  const amountNum = Number(amount);
  if (!amountNum || amountNum <= 0) {
    return json(400, { error: 'Enter a valid amount greater than ₹0.' });
  }
  if (!pin) {
    return json(400, { error: 'Passkey is required to authorize this transfer.' });
  }

  const toAddr = to_address.trim();
  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const senderResult = await client.query('SELECT * FROM users WHERE id = $1 FOR UPDATE', [auth.uid]);
    const sender = senderResult.rows[0];
    if (!sender) throw { statusCode: 401, message: 'Account no longer exists.' };

    if (!bcrypt.compareSync(String(pin), sender.pin_hash)) {
      throw { statusCode: 401, message: 'Incorrect passkey.' };
    }

    if (toAddr === sender.wallet_address) {
      throw { statusCode: 400, message: "You can't send funds to your own wallet." };
    }

    const recipientResult = await client.query('SELECT * FROM users WHERE wallet_address = $1 FOR UPDATE', [toAddr]);
    const recipient = recipientResult.rows[0];
    if (!recipient) throw { statusCode: 404, message: 'No account found with that wallet address.' };

    const amountPaise = toPaise(amountNum);
    if (amountPaise > sender.balance) throw { statusCode: 400, message: 'Insufficient balance.' };

    await client.query('UPDATE users SET balance = balance - $1 WHERE id = $2', [amountPaise, sender.id]);
    await client.query('UPDATE users SET balance = balance + $1 WHERE id = $2', [amountPaise, recipient.id]);
    await client.query(
      `INSERT INTO transactions (from_user_id, to_user_id, from_address, to_address, from_username, to_username, amount)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [sender.id, recipient.id, sender.wallet_address, recipient.wallet_address, sender.username, recipient.username, amountPaise]
    );

    const updated = await client.query('SELECT balance FROM users WHERE id = $1', [sender.id]);
    await client.query('COMMIT');

    return json(200, {
      success: true,
      balance: toRupees(updated.rows[0].balance),
      sent_to: recipient.username
    });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.statusCode) return json(err.statusCode, { error: err.message });
    console.error(err);
    return json(500, { error: 'Something went wrong. Please try again.' });
  } finally {
    client.release();
  }
};
