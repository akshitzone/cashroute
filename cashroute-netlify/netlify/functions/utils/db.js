const { Pool } = require('pg');

// Reused across warm function invocations. Use Supabase's "Connection pooling"
// URI (port 6543, pgbouncer) for DATABASE_URL — serverless functions open a lot
// of short-lived connections, and the pooled URI handles that far better than
// the direct connection string.
let pool;

function getPool() {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
      max: 3
    });
  }
  return pool;
}

module.exports = { getPool };
