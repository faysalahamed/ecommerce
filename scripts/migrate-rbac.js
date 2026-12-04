const { Client } = require('pg');
require('dotenv').config();

const conn = process.env.DATABASE_URL || 'postgresql://daraz_user:change_me_in_prod@localhost:5432/daraz?schema=public';

const DEFAULT_RIGHTS = [
  // Products & Field-level permissions
  { key: 'product.view', label: 'View Products', module: 'products', description: 'View product listings, details, and inventory' },
  { key: 'product.create', label: 'Create Products', module: 'products', description: 'Add new products to the catalog' },
  { key: 'product.update', label: 'Update Products', module: 'products', description: 'Modify existing product details' },
  { key: 'product.delete', label: 'Delete Products', module: 'products', description: 'Remove products from catalog' },
  { key: 'product.field.price', label: 'Edit Product Price & Compare Price', module: 'products', description: 'Modify selling price and original strike price' },
  { key: 'product.field.purchasePrice', label: 'View & Edit Purchase Value / Profit', module: 'products', description: 'Access wholesale cost, gross profit, and clearance loss-sale toggle' },
  { key: 'product.field.stock', label: 'Edit Product Stock & SKU', module: 'products', description: 'Update warehouse stock quantity and SKU codes' },
  { key: 'product.field.status', label: 'Edit Product Status & Badges', module: 'products', description: 'Change ACTIVE/INACTIVE status, Flash Sale, and Featured badges' },

  // Orders
  { key: 'order.view', label: 'View Orders', module: 'orders', description: 'View customer orders and invoices' },
  { key: 'order.update_status', label: 'Update Order Status', module: 'orders', description: 'Process, ship, and mark orders as delivered' },
  { key: 'order.cancel', label: 'Cancel / Refund Orders', module: 'orders', description: 'Cancel orders and trigger refund status' },

  // Catalog (Categories, Brands, Media)
  { key: 'category.manage', label: 'Manage Categories', module: 'catalog', description: 'Create, edit, and delete product categories' },
  { key: 'brand.manage', label: 'Manage Brands', module: 'catalog', description: 'Create, edit, and feature brands' },
  { key: 'media.manage', label: 'Manage Media Library', module: 'catalog', description: 'Upload and delete media assets' },

  // Marketing & Affiliate
  { key: 'coupon.manage', label: 'Manage Promo Codes', module: 'marketing', description: 'Create, edit, and assign affiliate promo codes' },
  { key: 'affiliate.view', label: 'View Affiliate Hub', module: 'marketing', description: 'Access affiliate links and commission earnings' },

  // Users & RBAC
  { key: 'user.view', label: 'View User Accounts', module: 'users', description: 'View registered customers and staff' },
  { key: 'user.manage_role', label: 'Assign User Roles', module: 'users', description: 'Change user roles and permissions' },
  { key: 'rbac.manage', label: 'Manage Roles & Rights', module: 'rbac', description: 'Create roles, rights, and assign menu/field permissions' },

  // CMS & Platform Configuration
  { key: 'cms.manage', label: 'Manage Sliders, Banners & Topbar', module: 'cms', description: 'Configure homepage sliders, promo banners, and top bar' },
  { key: 'delivery.manage', label: 'Manage Delivery Channels & Hubs', module: 'config', description: 'Configure delivery zones, hub pickup fees, and shipping' },
  { key: 'bundle.manage', label: 'Manage Flexi-Package Builder', module: 'config', description: 'Configure custom bundle builders and tiers' },
];

const ALL_RIGHT_KEYS = DEFAULT_RIGHTS.map((r) => r.key);

const DEFAULT_ROLES = [
  {
    name: 'ADMIN',
    label: 'Super Administrator',
    description: 'Full platform control including RBAC, finance, catalog, orders, and settings.',
    isSystem: true,
    menus: ['overview', 'profile', 'products', 'categories', 'brands', 'media', 'orders', 'coupons', 'affiliate', 'users', 'sliders', 'promo-banner', 'delivery-setup', 'flash-sale', 'topbar-config', 'bundles', 'role-permissions'],
    rights: ALL_RIGHT_KEYS,
  },
  {
    name: 'ORDER_MANAGER',
    label: 'Order Manager (Staff)',
    description: 'Fulfillment and operations staff. Can process orders and view products without altering sensitive cost/system settings.',
    isSystem: true,
    menus: ['overview', 'profile', 'orders', 'products', 'categories', 'brands', 'media', 'bundles', 'coupons', 'delivery-setup'],
    rights: ['product.view', 'order.view', 'order.update_status', 'delivery.manage', 'coupon.manage'],
  },
  {
    name: 'RETAILER',
    label: 'Seller / Retailer',
    description: 'Store owner. Manages own store products, stock, pricing, and seller orders.',
    isSystem: true,
    menus: ['overview', 'profile', 'products', 'brands', 'media', 'orders', 'coupons', 'affiliate'],
    rights: ['product.view', 'product.create', 'product.update', 'product.delete', 'product.field.price', 'product.field.purchasePrice', 'product.field.stock', 'product.field.status', 'order.view', 'order.update_status', 'media.manage', 'coupon.manage', 'affiliate.view'],
  },
  {
    name: 'CATALOG_MANAGER',
    label: 'Catalog Manager',
    description: 'Reviews categories, brands, media, and product listings. Cannot change platform financial or user role settings.',
    isSystem: false,
    menus: ['overview', 'profile', 'products', 'categories', 'brands', 'media'],
    rights: ['product.view', 'product.create', 'product.update', 'product.field.status', 'category.manage', 'brand.manage', 'media.manage'],
  },
  {
    name: 'SUPPORT_AGENT',
    label: 'Support Agent',
    description: 'Handles customer inquiries and order status visibility. View-only product & order access.',
    isSystem: false,
    menus: ['overview', 'profile', 'orders', 'products'],
    rights: ['product.view', 'order.view'],
  },
  {
    name: 'CUSTOMER',
    label: 'Customer (Shopper)',
    description: 'Registered shopper. Accesses personal orders, profile, and affiliate referral dashboard.',
    isSystem: true,
    menus: ['orders', 'profile', 'affiliate'],
    rights: ['order.view', 'affiliate.view'],
  },
];

async function main() {
  const client = new Client({ connectionString: conn });
  await client.connect();
  console.log('Connected to PostgreSQL...');

  // 1. Add user permission override columns
  await client.query(`
    ALTER TABLE "User"
      ADD COLUMN IF NOT EXISTS "customMenus" TEXT,
      ADD COLUMN IF NOT EXISTS "customRights" TEXT,
      ADD COLUMN IF NOT EXISTS "deniedRights" TEXT;
  `);
  console.log('Updated User table with customMenus, customRights, deniedRights.');

  // 2. Create RbacRole and RbacRight tables
  await client.query(`
    CREATE TABLE IF NOT EXISTS "RbacRole" (
      "id" TEXT PRIMARY KEY,
      "name" TEXT UNIQUE NOT NULL,
      "label" TEXT NOT NULL,
      "description" TEXT,
      "isSystem" BOOLEAN DEFAULT false NOT NULL,
      "menus" TEXT DEFAULT '[]' NOT NULL,
      "rights" TEXT DEFAULT '[]' NOT NULL,
      "createdAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
      "updatedAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP NOT NULL
    );
    CREATE INDEX IF NOT EXISTS "RbacRole_name_idx" ON "RbacRole"("name");

    CREATE TABLE IF NOT EXISTS "RbacRight" (
      "id" TEXT PRIMARY KEY,
      "key" TEXT UNIQUE NOT NULL,
      "label" TEXT NOT NULL,
      "module" TEXT NOT NULL,
      "description" TEXT,
      "isSystem" BOOLEAN DEFAULT true NOT NULL,
      "createdAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
      "updatedAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP NOT NULL
    );
    CREATE INDEX IF NOT EXISTS "RbacRight_module_idx" ON "RbacRight"("module");
  `);
  console.log('Created RbacRole and RbacRight tables.');

  // 3. Seed default rights
  for (const right of DEFAULT_RIGHTS) {
    const id = 'right_' + right.key.replace(/[^a-zA-Z0-9]/g, '_');
    await client.query(
      `INSERT INTO "RbacRight" ("id", "key", "label", "module", "description", "isSystem", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       ON CONFLICT ("key") DO UPDATE SET
         "label" = EXCLUDED."label",
         "module" = EXCLUDED."module",
         "description" = EXCLUDED."description";`,
      [id, right.key, right.label, right.module, right.description]
    );
  }
  console.log(`Seeded ${DEFAULT_RIGHTS.length} system rights.`);

  // 4. Seed default roles
  for (const role of DEFAULT_ROLES) {
    const id = 'role_' + role.name.toLowerCase();
    await client.query(
      `INSERT INTO "RbacRole" ("id", "name", "label", "description", "isSystem", "menus", "rights", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       ON CONFLICT ("name") DO NOTHING;`,
      [id, role.name, role.label, role.description, role.isSystem, JSON.stringify(role.menus), JSON.stringify(role.rights)]
    );
  }
  console.log(`Seeded ${DEFAULT_ROLES.length} default roles.`);

  await client.end();
}

main().catch((err) => {
  console.error('RBAC migration failed:', err);
  process.exit(1);
});
