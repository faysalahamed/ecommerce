import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getSession, hashPassword } from '@/lib/auth'
import { normalizePhone } from '@/lib/otp'
import { STORE_ROLE_MENUS, type StoreStaffRole } from '@/lib/store-staff'
import { parsePermissionList } from '@/lib/permissions'
import { successResponse, errorResponse } from '@/lib/api-response'

async function resolveOwnerContext(
  session: { userId: string; role: string } | null,
  requestedOwnerId?: string | null
): Promise<
  | { ok: false; error: string; status: number }
  | {
      ok: true
      owner: { id: string; role: string; storeOwnerId: string | null; storeName: string | null }
    }
> {
  if (!session) return { ok: false, error: 'Unauthorized', status: 401 }
  if (!['ADMIN', 'RETAILER'].includes(session.role)) {
    return { ok: false, error: 'Only store owners or admins can manage store staff', status: 403 }
  }

  const currentUser = await db.user.findUnique({
    where: { id: session.userId },
    select: { id: true, role: true, storeOwnerId: true, storeName: true },
  })
  if (!currentUser) return { ok: false, error: 'User not found', status: 404 }

  if (currentUser.role === 'RETAILER' && currentUser.storeOwnerId) {
    return { ok: false, error: 'Store employees cannot manage other store staff', status: 403 }
  }

  const ownerId =
    session.role === 'ADMIN' && requestedOwnerId ? requestedOwnerId : currentUser.id

  const owner =
    ownerId === currentUser.id
      ? currentUser
      : await db.user.findUnique({
          where: { id: ownerId },
          select: { id: true, role: true, storeOwnerId: true, storeName: true },
        })

  if (!owner) return { ok: false, error: 'Store owner not found', status: 404 }

  return { ok: true, owner }
}

function serializeStaff(u: {
  id: string
  name: string
  phone: string
  email: string | null
  storeRole: string | null
  customMenus: string | null
  phoneVerified: boolean
  createdAt: Date
}) {
  return {
    id: u.id,
    name: u.name,
    phone: u.phone,
    email: u.email,
    storeRole: u.storeRole || 'CASHIER',
    menus: parsePermissionList(u.customMenus),
    phoneVerified: u.phoneVerified,
    createdAt: u.createdAt.toISOString(),
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await getSession()
    const { searchParams } = new URL(req.url)
    const ctx = await resolveOwnerContext(session, searchParams.get('ownerId'))
    if (!ctx.ok) return errorResponse(ctx.error, ctx.status)

    const staff = await db.user.findMany({
      where: { storeOwnerId: ctx.owner.id },
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        storeRole: true,
        customMenus: true,
        phoneVerified: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    return successResponse({
      staff: staff.map(serializeStaff),
      storeName: ctx.owner.storeName || null,
    })
  } catch (e) {
    console.error('Store staff GET error:', e)
    return errorResponse('Failed to fetch store staff', 500)
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession()
    const body = await req.json().catch(() => ({}))
    const ctx = await resolveOwnerContext(session, body.ownerId)
    if (!ctx.ok) return errorResponse(ctx.error, ctx.status)

    const { name, phone, email, password, storeRole = 'CASHIER', menus } = body as {
      name?: string
      phone?: string
      email?: string | null
      password?: string
      storeRole?: StoreStaffRole
      menus?: string[]
    }

    if (!name || name.trim().length < 2) {
      return errorResponse('Employee name must be at least 2 characters', 400)
    }
    if (!phone || phone.trim().length < 10) {
      return errorResponse('Valid phone number is required', 400)
    }
    if (!password || password.length < 6) {
      return errorResponse('Password must be at least 6 characters', 400)
    }

    const normalizedPhone = normalizePhone(phone)
    const cleanEmail = email ? email.trim().toLowerCase() : null

    const dupPhone = await db.user.findUnique({ where: { phone: normalizedPhone } })
    if (dupPhone) {
      return errorResponse('A user with this phone number already exists', 409)
    }
    if (cleanEmail) {
      const dupEmail = await db.user.findUnique({ where: { email: cleanEmail } })
      if (dupEmail) {
        return errorResponse('A user with this email already exists', 409)
      }
    }

    const normalizedStoreRole: StoreStaffRole =
      storeRole === 'MANAGER' ? 'MANAGER' : 'CASHIER'
    const assignedMenus =
      Array.isArray(menus) && menus.length > 0
        ? menus
        : STORE_ROLE_MENUS[normalizedStoreRole]

    const hashed = await hashPassword(password)
    const created = await db.user.create({
      data: {
        name: name.trim(),
        phone: normalizedPhone,
        email: cleanEmail,
        password: hashed,
        role: 'RETAILER',
        phoneVerified: true,
        storeName: ctx.owner.storeName || null,
        storeOwnerId: ctx.owner.id,
        storeRole: normalizedStoreRole,
        customMenus: JSON.stringify(assignedMenus),
      },
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        storeRole: true,
        customMenus: true,
        phoneVerified: true,
        createdAt: true,
      },
    })

    return successResponse({ staffMember: serializeStaff(created) }, 201)
  } catch (e) {
    console.error('Store staff POST error:', e)
    return errorResponse('Failed to create store employee', 500)
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getSession()
    const body = await req.json().catch(() => ({}))
    const ctx = await resolveOwnerContext(session, body.ownerId)
    if (!ctx.ok) return errorResponse(ctx.error, ctx.status)

    const { id, name, phone, email, password, storeRole, menus } = body as {
      id?: string
      name?: string
      phone?: string
      email?: string | null
      password?: string
      storeRole?: StoreStaffRole
      menus?: string[]
    }

    if (!id) return errorResponse('Employee ID is required', 400)

    const existing = await db.user.findUnique({ where: { id } })
    if (!existing || existing.storeOwnerId !== ctx.owner.id) {
      return errorResponse('Store employee not found', 404)
    }

    const updateData: Record<string, unknown> = {}
    if (name !== undefined) {
      if (name.trim().length < 2) return errorResponse('Name must be at least 2 characters', 400)
      updateData.name = name.trim()
    }
    if (phone !== undefined) {
      const normalizedPhone = normalizePhone(phone)
      const dupPhone = await db.user.findFirst({
        where: { phone: normalizedPhone, NOT: { id } },
      })
      if (dupPhone) return errorResponse('Phone number is already registered', 409)
      updateData.phone = normalizedPhone
    }
    if (email !== undefined) {
      const cleanEmail = email ? email.trim().toLowerCase() : null
      if (cleanEmail) {
        const dupEmail = await db.user.findFirst({
          where: { email: cleanEmail, NOT: { id } },
        })
        if (dupEmail) return errorResponse('Email is already registered', 409)
      }
      updateData.email = cleanEmail
    }
    if (password && password.trim().length > 0) {
      if (password.length < 6) return errorResponse('Password must be at least 6 characters', 400)
      updateData.password = await hashPassword(password)
    }
    if (storeRole !== undefined) {
      const normalizedStoreRole: StoreStaffRole =
        storeRole === 'MANAGER' ? 'MANAGER' : 'CASHIER'
      updateData.storeRole = normalizedStoreRole
      if (!Array.isArray(menus)) {
        updateData.customMenus = JSON.stringify(STORE_ROLE_MENUS[normalizedStoreRole])
      }
    }
    if (Array.isArray(menus) && menus.length > 0) {
      updateData.customMenus = JSON.stringify(menus)
    }

    const updated = await db.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        storeRole: true,
        customMenus: true,
        phoneVerified: true,
        createdAt: true,
      },
    })

    return successResponse({ staffMember: serializeStaff(updated) })
  } catch (e) {
    console.error('Store staff PUT error:', e)
    return errorResponse('Failed to update store employee', 500)
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession()
    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')
    const ctx = await resolveOwnerContext(session, searchParams.get('ownerId'))
    if (!ctx.ok) return errorResponse(ctx.error, ctx.status)

    if (!id) return errorResponse('Employee ID is required', 400)

    const existing = await db.user.findUnique({ where: { id } })
    if (!existing || existing.storeOwnerId !== ctx.owner.id) {
      return errorResponse('Store employee not found', 404)
    }

    await db.user.update({
      where: { id },
      data: {
        storeOwnerId: null,
        storeRole: null,
        role: 'CUSTOMER',
        customMenus: null,
      },
    })

    return successResponse({ ok: true, removedId: id })
  } catch (e) {
    console.error('Store staff DELETE error:', e)
    return errorResponse('Failed to remove store employee', 500)
  }
}
