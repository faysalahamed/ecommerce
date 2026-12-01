const { Client } = require('pg');
require('dotenv').config();

const conn = process.env.DATABASE_URL || 'postgresql://daraz_user:change_me_in_prod@localhost:5432/daraz?schema=public';

async function main() {
  const client = new Client({ connectionString: conn });
  await client.connect();
  console.log('Connected to PostgreSQL database...');

  await client.query(`
    ALTER TABLE "Product" 
      ADD COLUMN IF NOT EXISTS "purchasePrice" DOUBLE PRECISION,
      ADD COLUMN IF NOT EXISTS "allowLossSale" BOOLEAN DEFAULT false,
      ADD COLUMN IF NOT EXISTS "options" TEXT;
  `);

  console.log('Successfully added purchasePrice, allowLossSale, and options columns to Product table!');
  await client.end();
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
