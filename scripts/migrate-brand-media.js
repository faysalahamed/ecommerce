const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const conn = process.env.DATABASE_URL || 'postgresql://daraz_user:change_me_in_prod@localhost:5432/daraz?schema=public';

function slugify(s) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

async function main() {
  const client = new Client({ connectionString: conn });
  await client.connect();
  console.log('Connected to PostgreSQL database...');

  // 1. Create Brand table
  await client.query(`
    CREATE TABLE IF NOT EXISTS "Brand" (
      "id" TEXT PRIMARY KEY,
      "name" TEXT UNIQUE NOT NULL,
      "slug" TEXT UNIQUE NOT NULL,
      "logo" TEXT,
      "description" TEXT,
      "website" TEXT,
      "isFeatured" BOOLEAN DEFAULT false NOT NULL,
      "status" TEXT DEFAULT 'ACTIVE' NOT NULL,
      "createdAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
      "updatedAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP NOT NULL
    );
    CREATE INDEX IF NOT EXISTS "Brand_status_idx" ON "Brand"("status");
    CREATE INDEX IF NOT EXISTS "Brand_isFeatured_idx" ON "Brand"("isFeatured");
  `);
  console.log('Created Brand table.');

  // 2. Create Media table
  await client.query(`
    CREATE TABLE IF NOT EXISTS "Media" (
      "id" TEXT PRIMARY KEY,
      "name" TEXT NOT NULL,
      "url" TEXT UNIQUE NOT NULL,
      "size" INTEGER,
      "mimeType" TEXT,
      "folder" TEXT DEFAULT 'products',
      "createdAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
      "updatedAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP NOT NULL
    );
    CREATE INDEX IF NOT EXISTS "Media_createdAt_idx" ON "Media"("createdAt");
  `);
  console.log('Created Media table.');

  // 3. Seed brands from existing products
  const productBrandsRes = await client.query(`
    SELECT DISTINCT "brand" FROM "Product" WHERE "brand" IS NOT NULL AND TRIM("brand") != '';
  `);
  for (const row of productBrandsRes.rows) {
    const brandName = row.brand.trim();
    if (!brandName) continue;
    const slug = slugify(brandName);
    const id = 'brand_' + slug.replace(/-/g, '_').substring(0, 20) + '_' + Math.random().toString(36).substring(2, 6);
    try {
      await client.query(
        `INSERT INTO "Brand" ("id", "name", "slug", "description", "status", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
         ON CONFLICT ("name") DO NOTHING;`,
        [id, brandName, slug, `Official products and verified items from ${brandName}.`]
      );
    } catch (err) {
      // Ignore conflict
    }
  }
  const brandCount = await client.query('SELECT count(*) FROM "Brand";');
  console.log(`Seeded brands. Total brands in table: ${brandCount.rows[0].count}`);

  // 4. Sync existing files in public/uploads to Media table
  const uploadDir = path.join(process.cwd(), 'public', 'uploads');
  if (fs.existsSync(uploadDir)) {
    const files = fs.readdirSync(uploadDir);
    for (const file of files) {
      const filePath = path.join(uploadDir, file);
      const stat = fs.statSync(filePath);
      if (stat.isFile()) {
        const url = `/uploads/${file}`;
        const id = 'media_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 6);
        const ext = path.extname(file).toLowerCase();
        let mime = 'image/jpeg';
        if (ext === '.png') mime = 'image/png';
        else if (ext === '.webp') mime = 'image/webp';
        else if (ext === '.gif') mime = 'image/gif';

        try {
          await client.query(
            `INSERT INTO "Media" ("id", "name", "url", "size", "mimeType", "folder", "createdAt", "updatedAt")
             VALUES ($1, $2, $3, $4, $5, 'uploads', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
             ON CONFLICT ("url") DO NOTHING;`,
            [id, file, url, stat.size, mime]
          );
        } catch {
          // Ignore conflict
        }
      }
    }
  }
  const mediaCount = await client.query('SELECT count(*) FROM "Media";');
  console.log(`Synced media uploads. Total media in table: ${mediaCount.rows[0].count}`);

  await client.end();
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
