const { Client } = require('pg');
require('dotenv').config();

const conn =
  process.env.DATABASE_URL ||
  'postgresql://daraz_user:change_me_in_prod@localhost:5432/daraz?schema=public';

async function main() {
  const client = new Client({ connectionString: conn });
  await client.connect();
  console.log('Connected to PostgreSQL');

  // 1. Warehouse table
  await client.query(`
    CREATE TABLE IF NOT EXISTS "Warehouse" (
      "id" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "code" TEXT NOT NULL,
      "type" TEXT NOT NULL DEFAULT 'WAREHOUSE',
      "location" TEXT,
      "address" TEXT,
      "phone" TEXT,
      "isDefault" BOOLEAN NOT NULL DEFAULT false,
      "isActive" BOOLEAN NOT NULL DEFAULT true,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "Warehouse_pkey" PRIMARY KEY ("id")
    );
    CREATE UNIQUE INDEX IF NOT EXISTS "Warehouse_code_key" ON "Warehouse"("code");
    CREATE INDEX IF NOT EXISTS "Warehouse_isActive_idx" ON "Warehouse"("isActive");
    CREATE INDEX IF NOT EXISTS "Warehouse_type_idx" ON "Warehouse"("type");
  `);

  // 2. ProductInventory table
  await client.query(`
    CREATE TABLE IF NOT EXISTS "ProductInventory" (
      "id" TEXT NOT NULL,
      "productId" TEXT NOT NULL,
      "warehouseId" TEXT NOT NULL,
      "quantity" INTEGER NOT NULL DEFAULT 0,
      "reorderLevel" INTEGER NOT NULL DEFAULT 5,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "ProductInventory_pkey" PRIMARY KEY ("id"),
      CONSTRAINT "ProductInventory_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE,
      CONSTRAINT "ProductInventory_warehouseId_fkey" FOREIGN KEY ("warehouseId") REFERENCES "Warehouse"("id") ON DELETE CASCADE ON UPDATE CASCADE
    );
    CREATE UNIQUE INDEX IF NOT EXISTS "ProductInventory_productId_warehouseId_key" ON "ProductInventory"("productId", "warehouseId");
    CREATE INDEX IF NOT EXISTS "ProductInventory_warehouseId_idx" ON "ProductInventory"("warehouseId");
    CREATE INDEX IF NOT EXISTS "ProductInventory_productId_idx" ON "ProductInventory"("productId");
  `);

  // 3. InventoryLog table
  await client.query(`
    CREATE TABLE IF NOT EXISTS "InventoryLog" (
      "id" TEXT NOT NULL,
      "productId" TEXT NOT NULL,
      "warehouseId" TEXT NOT NULL,
      "targetWarehouseId" TEXT,
      "type" TEXT NOT NULL,
      "quantityChange" INTEGER NOT NULL,
      "balanceAfter" INTEGER NOT NULL,
      "reference" TEXT,
      "performedBy" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "InventoryLog_pkey" PRIMARY KEY ("id"),
      CONSTRAINT "InventoryLog_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE,
      CONSTRAINT "InventoryLog_warehouseId_fkey" FOREIGN KEY ("warehouseId") REFERENCES "Warehouse"("id") ON DELETE CASCADE ON UPDATE CASCADE
    );
    CREATE INDEX IF NOT EXISTS "InventoryLog_productId_idx" ON "InventoryLog"("productId");
    CREATE INDEX IF NOT EXISTS "InventoryLog_warehouseId_idx" ON "InventoryLog"("warehouseId");
    CREATE INDEX IF NOT EXISTS "InventoryLog_createdAt_idx" ON "InventoryLog"("createdAt");
  `);

  // 4. Add warehouseId & warehouseName to OrderItem
  await client.query(`
    ALTER TABLE "OrderItem"
    ADD COLUMN IF NOT EXISTS "warehouseId" TEXT,
    ADD COLUMN IF NOT EXISTS "warehouseName" TEXT;
  `);

  await client.query(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'OrderItem_warehouseId_fkey'
      ) THEN
        ALTER TABLE "OrderItem"
        ADD CONSTRAINT "OrderItem_warehouseId_fkey"
        FOREIGN KEY ("warehouseId") REFERENCES "Warehouse"("id") ON DELETE SET NULL ON UPDATE CASCADE;
      END IF;
    END $$;
  `);

  // 5. Seed default warehouse if none exists
  const whCheck = await client.query('SELECT "id" FROM "Warehouse" LIMIT 1');
  let defaultWarehouseId;
  if (whCheck.rows.length === 0) {
    defaultWarehouseId = 'wh_dhaka_main';
    await client.query(
      `INSERT INTO "Warehouse" ("id", "name", "code", "type", "location", "address", "isDefault", "isActive", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, $6, true, true, NOW())`,
      [defaultWarehouseId, 'Dhaka Central Warehouse', 'DHK-MAIN', 'WAREHOUSE', 'Dhaka', 'Main Fulfillment Center, Dhaka']
    );
    console.log('Seeded default warehouse: Dhaka Central Warehouse (DHK-MAIN)');
  } else {
    const defRes = await client.query('SELECT "id" FROM "Warehouse" WHERE "isDefault" = true LIMIT 1');
    defaultWarehouseId = defRes.rows[0]?.id || whCheck.rows[0].id;
  }

  // 6. Sync existing products that have no ProductInventory rows yet into defaultWarehouseId
  const productsRes = await client.query(`
    SELECT p."id", p."stock"
    FROM "Product" p
    WHERE NOT EXISTS (
      SELECT 1 FROM "ProductInventory" pi WHERE pi."productId" = p."id"
    )
  `);
  for (const p of productsRes.rows) {
    const invId = `inv_${p.id}_default`;
    await client.query(
      `INSERT INTO "ProductInventory" ("id", "productId", "warehouseId", "quantity", "reorderLevel", "updatedAt")
       VALUES ($1, $2, $3, $4, 5, NOW())
       ON CONFLICT ("productId", "warehouseId") DO NOTHING`,
      [invId, p.id, defaultWarehouseId, Math.max(0, Number(p.stock || 0))]
    );
  }
  console.log(`Synced ${productsRes.rows.length} existing product(s) into default warehouse.`);

  // 7. Seed inventory.manage right & 'inventory' menu for ADMIN, ORDER_MANAGER, CATALOG_MANAGER
  await client.query(
    `INSERT INTO "RbacRight" ("id", "key", "label", "module", "description", "isSystem", "updatedAt")
     VALUES ($1, $2, $3, $4, $5, true, NOW())
     ON CONFLICT ("key") DO UPDATE SET
       "label" = EXCLUDED."label",
       "module" = EXCLUDED."module",
       "description" = EXCLUDED."description",
       "updatedAt" = NOW()`,
    [
      'right_inventory_manage',
      'inventory.manage',
      'Manage Multi-Warehouse Inventory',
      'products',
      'Create warehouses/hubs, adjust stock per location, and transfer stock between warehouses',
    ]
  );

  for (const roleName of ['ADMIN', 'ORDER_MANAGER', 'CATALOG_MANAGER']) {
    const res = await client.query('SELECT "menus", "rights" FROM "RbacRole" WHERE "name" = $1', [roleName]);
    if (res.rows.length === 0) continue;
    let menus = [];
    let rights = [];
    try { menus = JSON.parse(res.rows[0].menus || '[]'); } catch {}
    try { rights = JSON.parse(res.rows[0].rights || '[]'); } catch {}
    let changed = false;
    if (!menus.includes('inventory')) { menus.push('inventory'); changed = true; }
    if (!rights.includes('inventory.manage')) { rights.push('inventory.manage'); changed = true; }
    if (changed) {
      await client.query(
        'UPDATE "RbacRole" SET "menus" = $1, "rights" = $2, "updatedAt" = NOW() WHERE "name" = $3',
        [JSON.stringify(menus), JSON.stringify(rights), roleName]
      );
      console.log(`Updated RbacRole ${roleName} with inventory menu & right.`);
    }
  }

  await client.end();
  console.log('Inventory migration completed.');
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
