import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession, createToken, setSessionCookie } from '@/lib/auth'
import { toUserDTO } from '@/lib/dto'
import { normalizePhone } from '@/lib/otp'

// GET /api/user/profile - Get current user profile
export async function GET() {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const user = await db.user.findUnique({
      where: { id: session.userId },
      select: {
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
        avatar: true,
        shopSlug: true,
        shopBanner: true,
        shopBio: true,
        affiliateCode: true,
        affiliateBalance: true,
        affiliateCommissionRate: true,
        referredById: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    return NextResponse.json({
      ok: true,
      user: toUserDTO(user),
    })
  } catch (error) {
    console.error('Fetch profile error:', error)
    return NextResponse.json({ error: 'Failed to fetch profile' }, { status: 500 })
  }
}

// PUT / PATCH /api/user/profile - Update personal info
export async function PUT(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const { name, email, phone, address, dateOfBirth, maritalStatus, marriageDay, occupation, avatar, storeName, shopSlug, shopBanner, shopBio, affiliateCode } = body

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return NextResponse.json({ error: 'Name must be at least 2 characters' }, { status: 400 })
    }

    const parseOptionalDate = (val: unknown, label: string): { date?: Date | null; error?: string } => {
      if (val === undefined) return {}
      if (!val) return { date: null }
      const parsed = new Date(String(val))
      if (Number.isNaN(parsed.getTime())) {
        return { error: `Invalid ${label} date` }
      }
      return { date: parsed }
    }

    const dobResult = parseOptionalDate(dateOfBirth, 'date of birth')
    if (dobResult.error) {
      return NextResponse.json({ error: dobResult.error }, { status: 400 })
    }

    const marriageResult = parseOptionalDate(marriageDay, 'marriage day')
    if (marriageResult.error) {
      return NextResponse.json({ error: marriageResult.error }, { status: 400 })
    }

    const updateData: {
      name: string
      email?: string | null
      phone?: string
      address?: string | null
      dateOfBirth?: Date | null
      maritalStatus?: string | null
      marriageDay?: Date | null
      occupation?: string | null
      avatar?: string | null
      storeName?: string | null
      shopSlug?: string | null
      shopBanner?: string | null
      shopBio?: string | null
      affiliateCode?: string | null
    } = {
      name: name.trim(),
    }

    if (dobResult.date !== undefined) {
      updateData.dateOfBirth = dobResult.date
    }
    if (maritalStatus !== undefined) {
      updateData.maritalStatus = maritalStatus ? String(maritalStatus).trim() : null
    }
    if (marriageResult.date !== undefined) {
      updateData.marriageDay = marriageResult.date
    }
    if (occupation !== undefined) {
      updateData.occupation = occupation ? String(occupation).trim() : null
    }

    // Email validation & uniqueness check
    if (email !== undefined) {
      const cleanEmail = email ? String(email).trim().toLowerCase() : null
      if (cleanEmail) {
        if (!/.+@.+\..+/.test(cleanEmail)) {
          return NextResponse.json({ error: 'Invalid email address format' }, { status: 400 })
        }
        const existingEmail = await db.user.findFirst({
          where: {
            email: cleanEmail,
            NOT: { id: session.userId },
          },
        })
        if (existingEmail) {
          return NextResponse.json({ error: 'This email is already in use by another account' }, { status: 400 })
        }
      }
      updateData.email = cleanEmail
    }

    // Phone validation & uniqueness check
    if (phone !== undefined && phone !== null && String(phone).trim() !== '') {
      const normalized = normalizePhone(String(phone).trim())
      if (normalized.length < 10) {
        return NextResponse.json({ error: 'Invalid phone number format' }, { status: 400 })
      }
      const existingPhone = await db.user.findFirst({
        where: {
          phone: normalized,
          NOT: { id: session.userId },
        },
      })
      if (existingPhone) {
        return NextResponse.json({ error: 'This phone number is already registered' }, { status: 400 })
      }
      updateData.phone = normalized
    }

    if (address !== undefined) {
      updateData.address = address ? String(address).trim() : null
    }

    if (avatar !== undefined) {
      updateData.avatar = avatar ? String(avatar).trim() : null
    }

    if (storeName !== undefined) {
      updateData.storeName = storeName ? String(storeName).trim() : null
    }

    if (shopBanner !== undefined) {
      updateData.shopBanner = shopBanner ? String(shopBanner).trim() : null
    }

    if (shopBio !== undefined) {
      updateData.shopBio = shopBio ? String(shopBio).trim() : null
    }

    // Shop username / slug validation
    if (shopSlug !== undefined) {
      const cleanSlug = shopSlug ? String(shopSlug).trim().toLowerCase().replace(/[^a-z0-9_-]/g, '') : null
      if (cleanSlug) {
        if (cleanSlug.length < 3) {
          return NextResponse.json({ error: 'Shop username must be at least 3 characters' }, { status: 400 })
        }
        const existingSlug = await db.user.findFirst({
          where: {
            shopSlug: cleanSlug,
            NOT: { id: session.userId },
          },
        })
        if (existingSlug) {
          return NextResponse.json({ error: 'This shop username is already taken. Please choose another one.' }, { status: 400 })
        }
      }
      updateData.shopSlug = cleanSlug
    }

    // Affiliate code customization
    if (affiliateCode !== undefined) {
      const cleanAff = affiliateCode ? String(affiliateCode).trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '') : null
      if (cleanAff) {
        if (cleanAff.length < 3) {
          return NextResponse.json({ error: 'Affiliate code must be at least 3 characters' }, { status: 400 })
        }
        const existingAff = await db.user.findFirst({
          where: {
            affiliateCode: cleanAff,
            NOT: { id: session.userId },
          },
        })
        if (existingAff) {
          return NextResponse.json({ error: 'This affiliate code is already taken. Please choose another one.' }, { status: 400 })
        }
      }
      updateData.affiliateCode = cleanAff
    }

    const updatedUser = await db.user.update({
      where: { id: session.userId },
      data: updateData,
      select: {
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
        avatar: true,
        shopSlug: true,
        shopBanner: true,
        shopBio: true,
        affiliateCode: true,
        affiliateBalance: true,
        affiliateCommissionRate: true,
        referredById: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    // Refresh JWT session cookie with updated name/email
    const token = await createToken({
      userId: updatedUser.id,
      email: updatedUser.email || '',
      role: updatedUser.role,
      name: updatedUser.name,
    })
    await setSessionCookie(token)

    return NextResponse.json({
      ok: true,
      message: 'Personal information updated successfully',
      user: toUserDTO(updatedUser),
    })
  } catch (error) {
    console.error('Update profile error:', error)
    return NextResponse.json({ error: 'Failed to update personal information' }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  return PUT(req)
}

