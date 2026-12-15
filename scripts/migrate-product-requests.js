const { Client } = require('pg');
require('dotenv').config();

const conn =
  process.env.DATABASE_URL ||
  'postgresql://daraz_user:change_me_in_prod@localhost:5432/daraz?schema=public';

async function main() {
  const client = new Client({ connectionString: conn });
  await client.connect();
  console.log('Connected to PostgreSQL');

  // 1. Create ProductRequest table if not exists
  await client.query(`
    CREATE TABLE IF NOT EXISTS "ProductRequest" (
      "id" TEXT NOT NULL,
      "userId" TEXT,
      "customerName" TEXT NOT NULL,
      "customerPhone" TEXT NOT NULL,
      "customerEmail" TEXT,
      "productName" TEXT NOT NULL,
      "brand" TEXT,
      "category" TEXT,
      "quantity" INTEGER NOT NULL DEFAULT 1,
      "budgetPrice" DOUBLE PRECISION,
      "referenceUrl" TEXT,
      "details" TEXT NOT NULL,
      "images" TEXT NOT NULL DEFAULT '[]',
      "status" TEXT NOT NULL DEFAULT 'PENDING',
      "adminNote" TEXT,
      "confirmedBy" TEXT,
      "confirmedAt" TIMESTAMP(3),
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "ProductRequest_pkey" PRIMARY KEY ("id"),
      CONSTRAINT "ProductRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE
    );
  `);

  await client.query(`
    CREATE INDEX IF NOT EXISTS "ProductRequest_userId_idx" ON "ProductRequest"("userId");
    CREATE INDEX IF NOT EXISTS "ProductRequest_status_idx" ON "ProductRequest"("status");
    CREATE INDEX IF NOT EXISTS "ProductRequest_createdAt_idx" ON "ProductRequest"("createdAt");
  `);
  console.log('ProductRequest table & indexes ensured.');

  // 2. Seed product_request.manage right
  await client.query(
    `INSERT INTO "RbacRight" ("id", "key", "label", "module", "description", "isSystem", "updatedAt")
     VALUES ($1, $2, $3, $4, $5, true, NOW())
     ON CONFLICT ("key") DO UPDATE SET
       "label" = EXCLUDED."label",
       "module" = EXCLUDED."module",
       "description" = EXCLUDED."description",
       "updatedAt" = NOW()`,
    [
      'right_product_request_manage',
      'product_request.manage',
      'Manage Product Requests',
      'orders',
      'View all customer product requests and confirm/reject purchase requests',
    ]
  );

  // 3. Add 'product-requests' menu to ADMIN, ORDER_MANAGER, CATALOG_MANAGER, CUSTOMER roles
  const rolesToUpdateMenus = ['ADMIN', 'ORDER_MANAGER', 'CATALOG_MANAGER', 'CUSTOMER'];
  for (const roleName of rolesToUpdateMenus) {
    const res = await client.query('SELECT "menus", "rights" FROM "RbacRole" WHERE "name" = $1', [roleName]);
    if (res.rows.length === 0) continue;

    let menus = [];
    let rights = [];
    try {
      menus = JSON.parse(res.rows[0].menus || '[]');
    } catch {}
    try {
      rights = JSON.parse(res.rows[0].rights || '[]');
    } catch {}

    let changed = false;
    if (!menus.includes('product-requests')) {
      menus.push('product-requests');
      changed = true;
    }
    if ((roleName === 'ADMIN' || roleName === 'CATALOG_MANAGER') && !rights.includes('product_request.manage')) {
      rights.push('product_request.manage');
      changed = true;
    }

    if (changed) {
      await client.query(
        'UPDATE "RbacRole" SET "menus" = $1, "rights" = $2, "updatedAt" = NOW() WHERE "name" = $3',
        [JSON.stringify(menus), JSON.stringify(rights), roleName]
      );
      console.log(`Updated RbacRole ${roleName} with product-requests.`);
    }
  }

  await client.end();
  console.log('Migration completed successfully.');
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
