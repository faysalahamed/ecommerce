import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getSession, hashPassword } from '@/lib/auth'
import { normalizePhone } from '@/lib/otp'
import {
  AdminCreateUserSchema,
  AdminUpdateUserSchema,
  toUserDTO,
} from '@/lib/dto'
import {
  successResponse,
  errorResponse,
  validationErrorResponse,
} from '@/lib/api-response'

const USER_SELECT = {
  id: true,
  email: true,
  phone: true,
  name: true,
  role: true,
  phoneVerified: true,
  address: true,
  dateOfBirth: true,
  maritalStatus: true,
  marriageDay: true,
  occupation: true,
  storeName: true,
  shopSlug: true,
  createdAt: true,
} as const

function parseOptionalDate(
  val: string | null | undefined,
  label: string
): { date?: Date | null; error?: string } {
  if (val === undefined) return {}
  if (!val) return { date: null }
  const parsed = new Date(val)
  if (Number.isNaN(parsed.getTime())) {
    return { error: `Invalid ${label} date` }
  }
  return { date: parsed }
}

async function generateUniqueShopSlug(nameSource: string): Promise<string> {
  const baseSlug =
    nameSource
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'shop'
  let candidate = baseSlug
  let count = 1
  while (true) {
    const existing = await db.user.findFirst({ where: { shopSlug: candidate } })
    if (!existing) return candidate
    candidate = `${baseSlug}-${count}`
    count++
  }
}

export async function GET() {
  try {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') {
      return errorResponse('Admin access required', 403)
    }
    const users = await db.user.findMany({
      select: USER_SELECT,
      orderBy: { createdAt: 'desc' },
    })
    return successResponse({
      users: users.map(toUserDTO),
    })
  } catch (e) {
    console.error('Admin users GET error:', e)
    return errorResponse('Failed to fetch users', 500)
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') {
      return errorResponse('Admin access required', 403)
    }

    const body = await req.json().catch(() => ({}))
    const validation = AdminCreateUserSchema.safeParse(body)
    if (!validation.success) {
      return validationErrorResponse(validation.error)
    }

    const {
      phone,
      email,
      password,
      name,
      role,
      phoneVerified,
      address,
      dateOfBirth,
      maritalStatus,
      marriageDay,
      occupation,
      storeName,
    } = validation.data

    const normalizedPhone = normalizePhone(phone)
    const cleanEmail = email ? email.trim().toLowerCase() : null

    const existingPhone = await db.user.findUnique({
      where: { phone: normalizedPhone },
    })
    if (existingPhone) {
      return errorResponse('A user with this phone number already exists', 409)
    }

    if (cleanEmail) {
      const existingEmail = await db.user.findUnique({
        where: { email: cleanEmail },
      })
      if (existingEmail) {
        return errorResponse('A user with this email already exists', 409)
      }
    }

    const dobResult = parseOptionalDate(dateOfBirth, 'date of birth')
    if (dobResult.error) return errorResponse(dobResult.error, 400)

    const marriageResult = parseOptionalDate(marriageDay, 'marriage day')
    if (marriageResult.error) return errorResponse(marriageResult.error, 400)

    const hashed = await hashPassword(password)
    const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase()
    const cleanNamePrefix =
      name
        .replace(/[^a-zA-Z0-9]/g, '')
        .substring(0, 4)
        .toUpperCase() || 'USER'
    const autoAffiliateCode = `AFF-${cleanNamePrefix}${randomSuffix}`

    const finalShopSlug =
      role === 'RETAILER'
        ? await generateUniqueShopSlug(storeName || name)
        : null

    const created = await db.user.create({
      data: {
        phone: normalizedPhone,
        email: cleanEmail,
        password: hashed,
        name: name.trim(),
        role,
        phoneVerified: phoneVerified ?? true,
        address: address ? address.trim() : null,
        dateOfBirth: dobResult.date ?? null,
        maritalStatus: maritalStatus ? maritalStatus.trim() : null,
        marriageDay: marriageResult.date ?? null,
        occupation: occupation ? occupation.trim() : null,
        storeName: role === 'RETAILER' ? storeName?.trim() || null : storeName?.trim() || null,
        shopSlug: finalShopSlug,
        affiliateCode: autoAffiliateCode,
        affiliateCommissionRate: 5.0,
        affiliateBalance: 0.0,
      },
      select: USER_SELECT,
    })

    return successResponse({ user: toUserDTO(created) }, 201)
  } catch (e) {
    console.error('Admin users POST error:', e)
    return errorResponse('Failed to create user', 500)
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') {
      return errorResponse('Admin access required', 403)
    }

    const body = await req.json().catch(() => ({}))
    const validation = AdminUpdateUserSchema.safeParse(body)
    if (!validation.success) {
      return validationErrorResponse(validation.error)
    }

    const {
      userId,
      name,
      phone,
      email,
      password,
      role,
      phoneVerified,
      address,
      dateOfBirth,
      maritalStatus,
      marriageDay,
      occupation,
      storeName,
    } = validation.data

    const existingUser = await db.user.findUnique({ where: { id: userId } })
    if (!existingUser) {
      return errorResponse('User not found', 404)
    }

    const updateData: Record<string, unknown> = {}

    if (name !== undefined) updateData.name = name.trim()
    if (role !== undefined) updateData.role = role
    if (phoneVerified !== undefined) updateData.phoneVerified = phoneVerified
    if (address !== undefined) updateData.address = address ? address.trim() : null
    if (maritalStatus !== undefined) {
      updateData.maritalStatus = maritalStatus ? maritalStatus.trim() : null
    }
    if (occupation !== undefined) {
      updateData.occupation = occupation ? occupation.trim() : null
    }
    if (storeName !== undefined) {
      updateData.storeName = storeName ? storeName.trim() : null
    }

    if (phone !== undefined) {
      const normalizedPhone = normalizePhone(phone)
      const dupPhone = await db.user.findFirst({
        where: { phone: normalizedPhone, NOT: { id: userId } },
      })
      if (dupPhone) {
        return errorResponse('Phone number is already registered to another user', 409)
      }
      updateData.phone = normalizedPhone
    }

    if (email !== undefined) {
      const cleanEmail = email ? email.trim().toLowerCase() : null
      if (cleanEmail) {
        const dupEmail = await db.user.findFirst({
          where: { email: cleanEmail, NOT: { id: userId } },
        })
        if (dupEmail) {
          return errorResponse('Email is already registered to another user', 409)
        }
      }
      updateData.email = cleanEmail
    }

    if (password && password.trim().length > 0) {
      updateData.password = await hashPassword(password)
    }

    const dobResult = parseOptionalDate(dateOfBirth, 'date of birth')
    if (dobResult.error) return errorResponse(dobResult.error, 400)
    if (dobResult.date !== undefined) updateData.dateOfBirth = dobResult.date

    const marriageResult = parseOptionalDate(marriageDay, 'marriage day')
    if (marriageResult.error) return errorResponse(marriageResult.error, 400)
    if (marriageResult.date !== undefined) updateData.marriageDay = marriageResult.date

    const targetRole = role ?? existingUser.role
    if (targetRole === 'RETAILER' && !existingUser.shopSlug) {
      updateData.shopSlug = await generateUniqueShopSlug(
        (storeName ?? existingUser.storeName ?? name ?? existingUser.name) || 'shop'
      )
    }

    const updated = await db.user.update({
      where: { id: userId },
      data: updateData,
      select: USER_SELECT,
    })

    return successResponse({
      user: toUserDTO(updated),
    })
  } catch (e) {
    console.error('Admin users PUT error:', e)
    return errorResponse('Failed to update user', 500)
  }
}
