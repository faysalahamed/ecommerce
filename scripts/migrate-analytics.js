const { Client } = require('pg');
require('dotenv').config();

const conn = process.env.DATABASE_URL || 'postgresql://daraz_user:change_me_in_prod@localhost:5432/daraz?schema=public';

async function main() {
  const client = new Client({ connectionString: conn });
  await client.connect();
  console.log('Connected to PostgreSQL successfully.');

  await client.query(`
    CREATE TABLE IF NOT EXISTS "AnalyticsEvent" (
      "id" TEXT PRIMARY KEY,
      "visitorId" TEXT NOT NULL,
      "userId" TEXT,
      "eventType" TEXT NOT NULL,
      "path" TEXT,
      "query" TEXT,
      "productId" TEXT,
      "productName" TEXT,
      "storeName" TEXT,
      "metadata" TEXT,
      "ip" TEXT,
      "userAgent" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS "AnalyticsEvent_eventType_createdAt_idx" ON "AnalyticsEvent"("eventType", "createdAt");
    CREATE INDEX IF NOT EXISTS "AnalyticsEvent_visitorId_idx" ON "AnalyticsEvent"("visitorId");
    CREATE INDEX IF NOT EXISTS "AnalyticsEvent_userId_idx" ON "AnalyticsEvent"("userId");
    CREATE INDEX IF NOT EXISTS "AnalyticsEvent_query_idx" ON "AnalyticsEvent"("query");
    CREATE INDEX IF NOT EXISTS "AnalyticsEvent_productId_idx" ON "AnalyticsEvent"("productId");

    CREATE TABLE IF NOT EXISTS "ContactMessage" (
      "id" TEXT PRIMARY KEY,
      "name" TEXT NOT NULL,
      "email" TEXT,
      "phone" TEXT,
      "subject" TEXT,
      "message" TEXT NOT NULL,
      "status" TEXT NOT NULL DEFAULT 'UNREAD',
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS "ContactMessage_status_createdAt_idx" ON "ContactMessage"("status", "createdAt");
  `);

  console.log('Successfully created AnalyticsEvent and ContactMessage tables!');
  await client.end();
}

main().catch((err) => {
  console.error('Migration error:', err);
  process.exit(1);
});

