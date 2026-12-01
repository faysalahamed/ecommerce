const { Client } = require('pg');
require('dotenv').config();

const conn = process.env.DATABASE_URL || 'postgresql://daraz_user:change_me_in_prod@localhost:5432/daraz?schema=public';

async function main() {
  const client = new Client({ connectionString: conn });
  await client.connect();
  console.log('Connected to PostgreSQL successfully.');

  await client.query(`
    CREATE TABLE IF NOT EXISTS "ProductQuestion" (
      "id" TEXT PRIMARY KEY,
      "productId" TEXT NOT NULL,
      "userId" TEXT NOT NULL,
      "question" TEXT NOT NULL,
      "answer" TEXT,
      "answeredAt" TIMESTAMP(3),
      "answeredBy" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "ProductQuestion_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE,
      CONSTRAINT "ProductQuestion_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
    );

    CREATE INDEX IF NOT EXISTS "ProductQuestion_productId_createdAt_idx" ON "ProductQuestion"("productId", "createdAt");
    CREATE INDEX IF NOT EXISTS "ProductQuestion_userId_idx" ON "ProductQuestion"("userId");
  `);

  console.log('Successfully created ProductQuestion table and indexes!');
  await client.end();
}

main().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});

