const { Client } = require('pg');
require('dotenv').config();

const conn = process.env.DATABASE_URL || 'postgresql://daraz_user:change_me_in_prod@localhost:5432/daraz?schema=public';

async function main() {
  const client = new Client({ connectionString: conn });
  await client.connect();
  console.log('Connected to PostgreSQL.');

  await client.query(`
    ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "cancelReason" TEXT;
    ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "refundStatus" TEXT;
  `);

  console.log('Added cancelReason and refundStatus to Order table.');
  await client.end();
}

main().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});

