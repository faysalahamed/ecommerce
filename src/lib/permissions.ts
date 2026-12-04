export type UserRole = 'ADMIN' | 'ORDER_MANAGER' | 'RETAILER' | 'CUSTOMER'

export interface MenuItemDefinition {
  id: string
  label: string
  labelBn: string
  group: 'core' | 'setup'
  description: string
  descriptionBn: string
  adminOnly?: boolean
}

export const DASHBOARD_MENU_DEFINITIONS: MenuItemDefinition[] = [
  // Group 1: Core Operations
  {
    id: 'overview',
    label: 'Overview & Stats',
    labelBn: 'ওভারভিউ ও পরিসংখ্যান',
    group: 'core',
    description: 'Dashboard sales, total revenue, items, and KPI summaries',
    descriptionBn: 'ড্যাশবোর্ড বিক্রয়, রাজস্ব এবং মূল পরিসংখ্যান',
  },
  {
    id: 'profile',
    label: 'My Profile & Security',
    labelBn: 'প্রোফাইল ও সিকিউরিটি',
    group: 'core',
    description: 'Personal info, phone, address, and password change security',
    descriptionBn: 'ব্যক্তিগত তথ্য, মোবাইল নম্বর এবং পাসওয়ার্ড পরিবর্তন',
  },
  {
    id: 'products',
    label: 'Products Management',
    labelBn: 'পণ্য ব্যবস্থাপনা',
    group: 'core',
    description: 'Add, edit, search, and manage products, prices, and stock',
    descriptionBn: 'নতুন পণ্য যুক্ত, সম্পাদনা, মূল্য ও স্টক ম্যানেজমেন্ট',
  },
  {
    id: 'categories',
    label: 'Categories Management',
    labelBn: 'ক্যাটাগরি ব্যবস্থাপনা',
    group: 'core',
    description: 'Create and organize hierarchical parent & child product categories',
    descriptionBn: 'প্যারেন্ট ও সাব-ক্যাটাগরি তৈরি ও সাজানো',
  },
  {
    id: 'brands',
    label: 'Brand Management',
    labelBn: 'ব্র্যান্ড ম্যানেজমেন্ট',
    group: 'core',
    description: 'Manage product brands, manufacturer logos, and official brand showcases',
    descriptionBn: 'প্রোডাক্ট ব্র্যান্ড, লোগো এবং অফিসিয়াল ব্র্যান্ড শোকেস',
  },
  {
    id: 'media',
    label: 'Media Management Library',
    labelBn: 'মিডিয়া লাইব্রেরি',
    group: 'core',
    description: 'Upload, manage and attach product images and promotional assets',
    descriptionBn: 'প্রোডাক্ট ছবি ও প্রমোশনাল ফাইল আপলোড এবং সংযুক্তি',
  },
  {
    id: 'orders',
    label: 'Orders & Fulfillment',
    labelBn: 'অর্ডার ও ডেলিভারি ইনবক্স',
    group: 'core',
    description: 'Gmail inbox style order processing, batch actions, and invoices',
    descriptionBn: 'জিমেইল স্টাইলে অর্ডার ট্র্যাকিং, কনফার্মেশন ও ইনভয়েস',
  },
  {
    id: 'coupons',
    label: 'Promo Codes & Coupons',
    labelBn: 'প্রোমো কোড ও কুপন',
    group: 'core',
    description: 'Create and manage discount promo codes, rules, and limits',
    descriptionBn: 'ডিসকাউন্ট প্রোমো কোড তৈরি ও ব্যবস্থাপনা',
  },
  {
    id: 'affiliate',
    label: 'Affiliate Marketing & Referrals',
    labelBn: 'এফিলিয়েট ও রেফারেল',
    group: 'core',
    description: 'Referral links, commission rates, and representative tracking',
    descriptionBn: 'রেফারেল লিংক, কমিশন আর্নিংস ও প্রতিনিধি ট্র্যাকিং',
  },
  {
    id: 'users',
    label: 'User Accounts & Roles',
    labelBn: 'ব্যবহারকারী ও রোলস',
    group: 'core',
    description: 'Manage customers, staff accounts, roles, and status',
    descriptionBn: 'গ্রাহক ও কর্মীদের অ্যাকাউন্ট এবং দায়িত্ব নির্ধারণ',
  },

  // Group 2: Website Setup & Configuration
  {
    id: 'sliders',
    label: 'Home Sliders',
    labelBn: 'হোম স্লাইডার',
    group: 'setup',
    description: 'Hero carousel slides, marketing promo images, and target links',
    descriptionBn: 'মূল পেজের স্লাইডার ইমেজ ও লিংক পরিবর্তন',
  },
  {
    id: 'promo-banner',
    label: 'Promotional Banner',
    labelBn: 'প্রমোশনাল ব্যানার',
    group: 'setup',
    description: 'Top emergency announcement ticker and discount marquee message',
    descriptionBn: 'ওয়েবসাইটের একদম উপরে গুরুত্বপূর্ণ নোটিশ বা প্রমো ব্যানার',
  },
  {
    id: 'delivery-setup',
    label: 'Delivery Channels & Hubs',
    labelBn: 'ডেলিভারি চ্যানেল ও হাব',
    group: 'setup',
    description: 'Configure Home Delivery fees and regional Delivery Hub pickup locations',
    descriptionBn: 'হোম ডেলিভারি চার্জ এবং হাব পিকআপ সেন্টার কনফিগারেশন',
  },
  {
    id: 'flash-sale',
    label: 'Flash Sale Setup',
    labelBn: 'ফ্ল্যাশ সেল সেটআপ',
    group: 'setup',
    description: 'Limited-time flash sale countdown timers and participating products',
    descriptionBn: 'নির্দিষ্ট সময়ের ফ্ল্যাশ ডিল এবং কাউন্টডাউন টাইমার',
  },
  {
    id: 'topbar-config',
    label: 'Top Bar & Header Sub-bar',
    labelBn: 'টপ বার ও হেডার সাব-বার',
    group: 'setup',
    description: 'Header phone numbers, download app badges, and category ticker',
    descriptionBn: 'হেডার হটলাইন, অ্যাপ ডাউনলোড লিংক ও ক্যাটাগরি বার',
  },
  {
    id: 'bundles',
    label: 'Flexi-Package Builder',
    labelBn: 'ফ্লেক্সি-প্যাকেজ বিল্ডার',
    group: 'setup',
    description: 'Configure custom multi-flavor bundle builders with volume pills & tiered discounts',
    descriptionBn: 'GP Flexiplan স্টাইলে কাস্টম বান্ডল প্যাকেজ বিল্ডার কনফিগারেশন',
  },
  {
    id: 'role-permissions',
    label: 'Role & Menu Permissions',
    labelBn: 'রোল ও মেনু পারমিশন',
    group: 'setup',
    description: 'Assign and control which dashboard menus each role can access',
    descriptionBn: 'কোন রোল কোন কোন মেনু দেখতে পারবে তা নির্ধারণ',
    adminOnly: true,
  },
]

export type RolePermissionsMap = {
  ADMIN: string[]
  ORDER_MANAGER: string[]
  RETAILER: string[]
  CUSTOMER: string[]
}

export const DEFAULT_ROLE_PERMISSIONS: RolePermissionsMap = {
  ADMIN: [
    'overview',
    'profile',
    'products',
    'categories',
    'brands',
    'media',
    'orders',
    'coupons',
    'affiliate',
    'users',
    'sliders',
    'promo-banner',
    'delivery-setup',
    'flash-sale',
    'topbar-config',
    'bundles',
    'role-permissions',
  ],
  ORDER_MANAGER: [
    'overview',
    'profile',
    'orders',
    'products',
    'categories',
    'brands',
    'media',
    'bundles',
    'coupons',
    'delivery-setup',
  ],
  RETAILER: [
    'overview',
    'profile',
    'products',
    'brands',
    'media',
    'orders',
    'coupons',
    'affiliate',
  ],
  CUSTOMER: [
    'orders',
    'profile',
    'affiliate',
  ],
}

export function parsePermissionList(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.filter((v): v is string => typeof v === 'string')
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed.filter((v): v is string => typeof v === 'string')
    } catch {
      return []
    }
  }
  return []
}

export function resolveEffectivePermissions(opts: {
  role: string
  roleMenus: string[]
  roleRights: string[]
  customMenus?: string[]
  customRights?: string[]
  deniedRights?: string[]
}): { menus: string[]; rights: string[] } {
  const deniedSet = new Set(opts.deniedRights || [])
  const menuSet = new Set<string>([...(opts.roleMenus || []), ...(opts.customMenus || [])])
  const rightSet = new Set<string>([...(opts.roleRights || []), ...(opts.customRights || [])])

  for (const d of deniedSet) {
    rightSet.delete(d)
  }

  return {
    menus: Array.from(menuSet),
    rights: Array.from(rightSet),
  }
}

export function hasRight(
  effectiveRights: string[] | undefined | null,
  rightKey: string,
  role?: string | null
): boolean {
  if (Array.isArray(effectiveRights)) {
    return effectiveRights.includes(rightKey)
  }
  if (role === 'ADMIN') return true
  return false
}

/**
 * Checks whether a given role (or user's resolved effectiveMenus) is allowed to see or access a specific menu.
 * ADMIN always has full access unless overridden; dynamic roles & direct user menus are supported.
 */
export function isMenuAllowedForRole(
  role: string | undefined | null,
  menuId: string,
  customMap?: Record<string, string[]> | Partial<RolePermissionsMap> | null,
  userEffectiveMenus?: string[] | null
): boolean {
  if (Array.isArray(userEffectiveMenus) && userEffectiveMenus.length > 0) {
    return userEffectiveMenus.includes(menuId)
  }
  if (!role) return false
  if (role === 'ADMIN') return true

  const customRecord = customMap as Record<string, string[]> | null | undefined
  const permissions = customRecord?.[role] || DEFAULT_ROLE_PERMISSIONS[role as UserRole]
  if (!permissions) return false

  return permissions.includes(menuId)
}

/**
 * Gets all permitted menu IDs for a user role.
 */
export function getPermittedMenusForRole(
  role: string | undefined | null,
  customMap?: Partial<RolePermissionsMap> | null
): string[] {
  if (!role) return []
  if (role === 'ADMIN') {
    return DASHBOARD_MENU_DEFINITIONS.map((m) => m.id)
  }

  const assigned = customMap?.[role as UserRole] || DEFAULT_ROLE_PERMISSIONS[role as UserRole] || []
  return assigned.filter((id) => id !== 'role-permissions')
}
