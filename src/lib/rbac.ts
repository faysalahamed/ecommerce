import { db } from '@/lib/db'
import {
  DEFAULT_ROLE_PERMISSIONS,
  parsePermissionList,
  resolveEffectivePermissions,
  type UserRole,
} from '@/lib/permissions'

export interface EffectiveUserPermissions {
  userId: string
  role: string
  menus: string[]
  rights: string[]
}

/**
 * Resolves a user's effective menus and rights on the server by combining:
 * 1. Their assigned RbacRole (menus + rights) from PostgreSQL
 * 2. Direct user overrides (customMenus, customRights)
 * 3. Explicit user denials (deniedRights)
 */
export async function getUserEffectivePermissions(userId: string): Promise<EffectiveUserPermissions | null> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      role: true,
      customMenus: true,
      customRights: true,
      deniedRights: true,
    },
  })

  if (!user) return null

  const rbacRole = await db.rbacRole.findUnique({
    where: { name: user.role },
  })

  const fallbackMenus = DEFAULT_ROLE_PERMISSIONS[user.role as UserRole] || []
  const roleMenus = rbacRole ? parsePermissionList(rbacRole.menus) : fallbackMenus
  const roleRights = rbacRole ? parsePermissionList(rbacRole.rights) : []

  const customMenus = parsePermissionList(user.customMenus)
  const customRights = parsePermissionList(user.customRights)
  const deniedRights = parsePermissionList(user.deniedRights)

  const resolved = resolveEffectivePermissions({
    role: user.role,
    roleMenus,
    roleRights,
    customMenus,
    customRights,
    deniedRights,
  })

  return {
    userId: user.id,
    role: user.role,
    menus: resolved.menus,
    rights: resolved.rights,
  }
}

/**
 * Checks whether a user has a specific right on the server.
 */
export async function checkServerRight(
  userId: string,
  rightKey: string
): Promise<{ allowed: boolean; effective: EffectiveUserPermissions | null }> {
  const effective = await getUserEffectivePermissions(userId)
  if (!effective) return { allowed: false, effective: null }

  // Check explicit denial first, then check effective rights
  const allowed = effective.rights.includes(rightKey)
  return { allowed, effective }
}
