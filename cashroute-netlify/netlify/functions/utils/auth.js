const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const JWT_SECRET = process.env.JWT_SECRET || 'cashroute-dev-secret-change-me';
const STARTING_BALANCE_PAISE = 1000000; // ₹10,000.00, fake test balance for new accounts

function json(statusCode, bodyObj) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(bodyObj)
  };
}

function signToken(user) {
  return jwt.sign({ uid: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });
}

// Returns { user, error }. If error is set, the caller should return it directly.
function requireAuth(event, pool) {
  const header = event.headers.authorization || event.headers.Authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return { error: json(401, { error: 'Not logged in.' }) };
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    return { uid: payload.uid, username: payload.username };
  } catch (e) {
    return { error: json(401, { error: 'Session expired. Please log in again.' }) };
  }
}

function generateWalletAddress() {
  return 'CR' + crypto.randomBytes(17).toString('hex');
}

function toRupees(paise) {
  return Math.round(Number(paise)) / 100;
}

function toPaise(rupees) {
  return Math.round(Number(rupees) * 100);
}

function parseBody(event) {
  try {
    return JSON.parse(event.body || '{}');
  } catch (e) {
    return {};
  }
}

module.exports = {
  JWT_SECRET,
  STARTING_BALANCE_PAISE,
  json,
  signToken,
  requireAuth,
  generateWalletAddress,
  toRupees,
  toPaise,
  parseBody
};
