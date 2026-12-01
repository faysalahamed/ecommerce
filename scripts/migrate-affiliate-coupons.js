const { Client } = require('pg');
require('dotenv').config();

const conn = process.env.DATABASE_URL || 'postgresql://daraz_user:change_me_in_prod@localhost:5432/daraz?schema=public';

async function main() {
  const client = new Client({ connectionString: conn });
  await client.connect();
  console.log('Connected to PostgreSQL.');

  // 1. Add shop & affiliate columns to User
  console.log('Adding columns to User table...');
  await client.query(`
    ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "shopSlug" TEXT;
    ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "shopBanner" TEXT;
    ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "shopBio" TEXT;
    ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "affiliateCode" TEXT;
    ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "referredById" TEXT REFERENCES "User"("id") ON DELETE SET NULL;
    ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "affiliateCommissionRate" DOUBLE PRECISION DEFAULT 5.0;
    ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "affiliateBalance" DOUBLE PRECISION DEFAULT 0.0;
  `);

  await client.query(`
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'User_shopSlug_key') THEN
        ALTER TABLE "User" ADD CONSTRAINT "User_shopSlug_key" UNIQUE ("shopSlug");
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'User_affiliateCode_key') THEN
        ALTER TABLE "User" ADD CONSTRAINT "User_affiliateCode_key" UNIQUE ("affiliateCode");
      END IF;
    END $$;
  `);

  // 2. Add coupon & affiliate columns to Order
  console.log('Adding columns to Order table...');
  await client.query(`
    ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "couponCode" TEXT;
    ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "discount" DOUBLE PRECISION DEFAULT 0.0;
    ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "affiliateId" TEXT REFERENCES "User"("id") ON DELETE SET NULL;
    ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "affiliateCommission" DOUBLE PRECISION DEFAULT 0.0;
  `);

  // 3. Create Coupon table
  console.log('Creating Coupon table...');
  await client.query(`
    CREATE TABLE IF NOT EXISTS "Coupon" (
      "id" TEXT PRIMARY KEY,
      "code" TEXT UNIQUE NOT NULL,
      "discountType" TEXT NOT NULL DEFAULT 'PERCENTAGE',
      "discountValue" DOUBLE PRECISION NOT NULL,
      "minOrderAmount" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
      "maxDiscount" DOUBLE PRECISION,
      "startDate" TIMESTAMP(3),
      "endDate" TIMESTAMP(3),
      "usageLimit" INTEGER,
      "usedCount" INTEGER NOT NULL DEFAULT 0,
      "active" BOOLEAN NOT NULL DEFAULT true,
      "affiliateId" TEXT REFERENCES "User"("id") ON DELETE SET NULL,
      "affiliateCommissionRate" DOUBLE PRECISION,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS "Coupon_code_idx" ON "Coupon"("code");
    CREATE INDEX IF NOT EXISTS "Coupon_active_idx" ON "Coupon"("active");
    CREATE INDEX IF NOT EXISTS "Coupon_affiliateId_idx" ON "Coupon"("affiliateId");
  `);

  // 4. Create AffiliateEarning table
  console.log('Creating AffiliateEarning table...');
  await client.query(`
    CREATE TABLE IF NOT EXISTS "AffiliateEarning" (
      "id" TEXT PRIMARY KEY,
      "affiliateId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
      "referredUserId" TEXT REFERENCES "User"("id") ON DELETE SET NULL,
      "orderId" TEXT REFERENCES "Order"("id") ON DELETE SET NULL,
      "couponCode" TEXT,
      "amount" DOUBLE PRECISION NOT NULL,
      "rate" DOUBLE PRECISION NOT NULL,
      "type" TEXT NOT NULL DEFAULT 'ORDER_COMMISSION',
      "status" TEXT NOT NULL DEFAULT 'APPROVED',
      "notes" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS "AffiliateEarning_affiliateId_idx" ON "AffiliateEarning"("affiliateId");
    CREATE INDEX IF NOT EXISTS "AffiliateEarning_orderId_idx" ON "AffiliateEarning"("orderId");
    CREATE INDEX IF NOT EXISTS "AffiliateEarning_createdAt_idx" ON "AffiliateEarning"("createdAt");
  `);

  // 5. Populate default shopSlug for existing retailers and affiliateCode
  console.log('Generating slugs and codes for existing users...');
  const usersRes = await client.query(`SELECT id, name, role, "storeName", "shopSlug", "affiliateCode" FROM "User"`);
  for (const u of usersRes.rows) {
    let slug = u.shopSlug;
    let affCode = u.affiliateCode;

    if (!slug && (u.role === 'RETAILER' || u.role === 'ADMIN' || u.storeName)) {
      const base = (u.storeName || u.name || 'shop')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'shop';
      slug = `${base}-${u.id.slice(-4)}`;
    }

    if (!affCode && (u.role === 'ADMIN' || u.role === 'ORDER_MANAGER' || u.role === 'RETAILER')) {
      const baseCode = (u.name || 'PARTNER').toUpperCase().replace(/[^A-Z0-9]+/g, '').slice(0, 6) || 'AFF';
      affCode = `REF-${baseCode}-${u.id.slice(-3).toUpperCase()}`;
    }

    if (slug !== u.shopSlug || affCode !== u.affiliateCode) {
      await client.query(
        `UPDATE "User" SET "shopSlug" = COALESCE($1, "shopSlug"), "affiliateCode" = COALESCE($2, "affiliateCode") WHERE id = $3`,
        [slug || null, affCode || null, u.id]
      );
    }
  }

  // 6. Seed demo coupons if table is empty
  const couponCountRes = await client.query(`SELECT COUNT(*) FROM "Coupon"`);
  if (parseInt(couponCountRes.rows[0].count, 10) === 0) {
    console.log('Seeding initial demo coupons...');
    const now = new Date();
    const oneMonthLater = new Date(now.getTime() + 30 * 86400 * 1000);

    const demoCoupons = [
      {
        id: 'cpn_welcome10',
        code: 'WELCOME10',
        discountType: 'PERCENTAGE',
        discountValue: 10,
        minOrderAmount: 300,
        maxDiscount: 200,
        startDate: now,
        endDate: oneMonthLater,
        usageLimit: 500,
        active: true,
      },
      {
        id: 'cpn_save50',
        code: 'SAVE50',
        discountType: 'FIXED',
        discountValue: 50,
        minOrderAmount: 500,
        maxDiscount: 50,
        startDate: now,
        endDate: oneMonthLater,
        usageLimit: 1000,
        active: true,
      },
      {
        id: 'cpn_mega15',
        code: 'MEGA15',
        discountType: 'PERCENTAGE',
        discountValue: 15,
        minOrderAmount: 1000,
        maxDiscount: 500,
        startDate: now,
        endDate: oneMonthLater,
        usageLimit: 200,
        active: true,
      },
    ];

    for (const c of demoCoupons) {
      await client.query(`
        INSERT INTO "Coupon" ("id", "code", "discountType", "discountValue", "minOrderAmount", "maxDiscount", "startDate", "endDate", "usageLimit", "active", "createdAt", "updatedAt")
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW())
        ON CONFLICT ("code") DO NOTHING
      `, [c.id, c.code, c.discountType, c.discountValue, c.minOrderAmount, c.maxDiscount, c.startDate, c.endDate, c.usageLimit, c.active]);
    }
    console.log('Seeded demo coupons: WELCOME10, SAVE50, MEGA15');
  }

  console.log('Affiliate and Coupon migration completed successfully!');
  await client.end();
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});

