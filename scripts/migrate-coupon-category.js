const { Client } = require('pg');
require('dotenv').config();

const conn = process.env.DATABASE_URL || 'postgresql://daraz_user:change_me_in_prod@localhost:5432/daraz?schema=public';

async function main() {
  const client = new Client({ connectionString: conn });
  await client.connect();
  console.log('Connected to PostgreSQL.');

  console.log('Adding categoryId to Coupon table...');
  await client.query(`
    ALTER TABLE "Coupon" ADD COLUMN IF NOT EXISTS "categoryId" TEXT REFERENCES "Category"("id") ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS "Coupon_categoryId_idx" ON "Coupon"("categoryId");
  `);

  console.log('Successfully updated Coupon table with categoryId!');
  await client.end();
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
