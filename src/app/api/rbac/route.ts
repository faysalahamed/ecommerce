import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { checkServerRight } from '@/lib/rbac'
import { DASHBOARD_MENU_DEFINITIONS, parsePermissionList } from '@/lib/permissions'

async function requireRbacManager(session: { userId: string; role: string } | null) {
  if (!session) return false
  if (session.role === 'ADMIN') return true
  const check = await checkServerRight(session.userId, 'rbac.manage')
  return check.allowed
}

// GET /api/rbac — Fetch roles, rights, users, and menu definitions
export async function GET() {
  try {
    const session = await getSession()
    const allowed = await requireRbacManager(session)
    if (!allowed) {
      return NextResponse.json({ error: 'Unauthorized: RBAC management permission required' }, { status: 403 })
    }

    const [rolesRaw, rights, usersRaw] = await Promise.all([
      db.rbacRole.findMany({ orderBy: [{ isSystem: 'desc' }, { createdAt: 'asc' }] }),
      db.rbacRight.findMany({ orderBy: [{ module: 'asc' }, { key: 'asc' }] }),
      db.user.findMany({
        select: {
          id: true,
          name: true,
          phone: true,
          email: true,
          role: true,
          storeName: true,
          customMenus: true,
          customRights: true,
          deniedRights: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
    ])

    const roles = rolesRaw.map((r) => ({
      ...r,
      menus: parsePermissionList(r.menus),
      rights: parsePermissionList(r.rights),
    }))

    const users = usersRaw.map((u) => ({
      ...u,
      customMenus: parsePermissionList(u.customMenus),
      customRights: parsePermissionList(u.customRights),
      deniedRights: parsePermissionList(u.deniedRights),
    }))

    return NextResponse.json({
      ok: true,
      roles,
      rights,
      users,
      menuDefinitions: DASHBOARD_MENU_DEFINITIONS,
    })
  } catch (error) {
    console.error('RBAC GET error:', error)
    return NextResponse.json({ error: 'Failed to load RBAC configuration' }, { status: 500 })
  }
}

// POST /api/rbac — Create a new Role or Right
export async function POST(req: NextRequest) {
  try {
    const session = await getSession()
    const allowed = await requireRbacManager(session)
    if (!allowed) {
      return NextResponse.json({ error: 'Unauthorized: RBAC management permission required' }, { status: 403 })
    }

    const body = await req.json()
    const { action } = body

    if (action === 'create_role') {
      const { name, label, description, menus = [], rights = [] } = body
      if (!name || !label) {
        return NextResponse.json({ error: 'Role key name and display label are required' }, { status: 400 })
      }
      const cleanName = String(name)
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_]+/g, '_')
        .replace(/^_+|_+$/g, '')

      if (!cleanName) {
        return NextResponse.json({ error: 'Invalid role name' }, { status: 400 })
      }

      const existing = await db.rbacRole.findUnique({ where: { name: cleanName } })
      if (existing) {
        return NextResponse.json({ error: `Role "${cleanName}" already exists` }, { status: 409 })
      }

      const created = await db.rbacRole.create({
        data: {
          name: cleanName,
          label: String(label).trim(),
          description: description?.trim() || null,
          isSystem: false,
          menus: JSON.stringify(Array.isArray(menus) ? menus : []),
          rights: JSON.stringify(Array.isArray(rights) ? rights : []),
        },
      })

      return NextResponse.json({
        ok: true,
        role: {
          ...created,
          menus: parsePermissionList(created.menus),
          rights: parsePermissionList(created.rights),
        },
      }, { status: 201 })
    }

    if (action === 'create_right') {
      const { key, label, module = 'custom', description } = body
      if (!key || !label) {
        return NextResponse.json({ error: 'Right key and label are required' }, { status: 400 })
      }
      const cleanKey = String(key)
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9._-]+/g, '.')

      const existing = await db.rbacRight.findUnique({ where: { key: cleanKey } })
      if (existing) {
        return NextResponse.json({ error: `Right "${cleanKey}" already exists` }, { status: 409 })
      }

      const created = await db.rbacRight.create({
        data: {
          key: cleanKey,
          label: String(label).trim(),
          module: String(module).trim().toLowerCase() || 'custom',
          description: description?.trim() || null,
          isSystem: false,
        },
      })

      return NextResponse.json({ ok: true, right: created }, { status: 201 })
    }

    return NextResponse.json({ error: 'Invalid RBAC action' }, { status: 400 })
  } catch (error: any) {
    console.error('RBAC POST error:', error)
    return NextResponse.json({ error: error.message || 'Failed to create RBAC entry' }, { status: 500 })
  }
}

// PUT /api/rbac — Update Role menus/rights OR Direct User permissions
export async function PUT(req: NextRequest) {
  try {
    const session = await getSession()
    const allowed = await requireRbacManager(session)
    if (!allowed) {
      return NextResponse.json({ error: 'Unauthorized: RBAC management permission required' }, { status: 403 })
    }

    const body = await req.json()
    const { action } = body

    if (action === 'update_role') {
      const { roleId, label, description, menus, rights } = body
      if (!roleId) return NextResponse.json({ error: 'roleId is required' }, { status: 400 })

      const existing = await db.rbacRole.findUnique({ where: { id: roleId } })
      if (!existing) return NextResponse.json({ error: 'Role not found' }, { status: 404 })

      const updated = await db.rbacRole.update({
        where: { id: roleId },
        data: {
          label: label !== undefined ? String(label).trim() : existing.label,
          description: description !== undefined ? (description?.trim() || null) : existing.description,
          menus: menus !== undefined ? JSON.stringify(Array.isArray(menus) ? menus : []) : existing.menus,
          rights: rights !== undefined ? JSON.stringify(Array.isArray(rights) ? rights : []) : existing.rights,
        },
      })

      // Sync SiteConfig 'role_permissions' so legacy readers stay consistent
      try {
        const allRoles = await db.rbacRole.findMany()
        const map: Record<string, string[]> = {}
        for (const r of allRoles) {
          map[r.name] = parsePermissionList(r.menus)
        }
        await db.siteConfig.upsert({
          where: { key: 'role_permissions' },
          create: { key: 'role_permissions', value: JSON.stringify(map) },
          update: { value: JSON.stringify(map) },
        })
      } catch {
        // non-fatal sync
      }

      return NextResponse.json({
        ok: true,
        role: {
          ...updated,
          menus: parsePermissionList(updated.menus),
          rights: parsePermissionList(updated.rights),
        },
      })
    }

    if (action === 'update_user_permissions') {
      const { userId, role, customMenus, customRights, deniedRights } = body
      if (!userId) return NextResponse.json({ error: 'userId is required' }, { status: 400 })

      const targetUser = await db.user.findUnique({ where: { id: userId } })
      if (!targetUser) return NextResponse.json({ error: 'User not found' }, { status: 404 })

      const updateData: any = {}
      if (role !== undefined) {
        const roleExists = await db.rbacRole.findUnique({ where: { name: String(role) } })
        if (!roleExists) {
          return NextResponse.json({ error: `Role "${role}" does not exist` }, { status: 400 })
        }
        updateData.role = roleExists.name
      }
      if (customMenus !== undefined) {
        updateData.customMenus = Array.isArray(customMenus) ? JSON.stringify(customMenus) : null
      }
      if (customRights !== undefined) {
        updateData.customRights = Array.isArray(customRights) ? JSON.stringify(customRights) : null
      }
      if (deniedRights !== undefined) {
        updateData.deniedRights = Array.isArray(deniedRights) ? JSON.stringify(deniedRights) : null
      }

      const updated = await db.user.update({
        where: { id: userId },
        data: updateData,
        select: {
          id: true,
          name: true,
          phone: true,
          email: true,
          role: true,
          storeName: true,
          customMenus: true,
          customRights: true,
          deniedRights: true,
          createdAt: true,
        },
      })

      return NextResponse.json({
        ok: true,
        user: {
          ...updated,
          customMenus: parsePermissionList(updated.customMenus),
          customRights: parsePermissionList(updated.customRights),
          deniedRights: parsePermissionList(updated.deniedRights),
        },
      })
    }

    return NextResponse.json({ error: 'Invalid RBAC action' }, { status: 400 })
  } catch (error: any) {
    console.error('RBAC PUT error:', error)
    return NextResponse.json({ error: error.message || 'Failed to update RBAC entry' }, { status: 500 })
  }
}

// DELETE /api/rbac?type=role|right&id=...
export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession()
    const allowed = await requireRbacManager(session)
    if (!allowed) {
      return NextResponse.json({ error: 'Unauthorized: RBAC management permission required' }, { status: 403 })
    }

    const { searchParams } = new URL(req.url)
    const type = searchParams.get('type')
    const id = searchParams.get('id')

    if (!type || !id) {
      return NextResponse.json({ error: 'type and id are required' }, { status: 400 })
    }

    if (type === 'role') {
      const role = await db.rbacRole.findUnique({ where: { id } })
      if (!role) return NextResponse.json({ error: 'Role not found' }, { status: 404 })
      if (role.isSystem) {
        return NextResponse.json({ error: 'System roles cannot be deleted' }, { status: 400 })
      }
      await db.rbacRole.delete({ where: { id } })
      return NextResponse.json({ ok: true, message: `Role "${role.label}" deleted` })
    }

    if (type === 'right') {
      const right = await db.rbacRight.findUnique({ where: { id } })
      if (!right) return NextResponse.json({ error: 'Right not found' }, { status: 404 })
      if (right.isSystem) {
        return NextResponse.json({ error: 'System rights cannot be deleted' }, { status: 400 })
      }
      await db.rbacRight.delete({ where: { id } })
      return NextResponse.json({ ok: true, message: `Right "${right.key}" deleted` })
    }

    return NextResponse.json({ error: 'Invalid delete type' }, { status: 400 })
  } catch (error: any) {
    console.error('RBAC DELETE error:', error)
    return NextResponse.json({ error: error.message || 'Failed to delete RBAC entry' }, { status: 500 })
  }
}
