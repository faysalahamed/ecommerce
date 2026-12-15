export type StoreStaffRole = 'MANAGER' | 'CASHIER'

export const STORE_ROLE_MENUS: Record<StoreStaffRole, string[]> = {
  CASHIER: ['overview', 'profile', 'pos', 'orders'],
  MANAGER: ['overview', 'profile', 'products', 'inventory', 'orders', 'pos', 'coupons'],
}
