import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { toUserDTO } from '@/lib/dto'
import { successResponse } from '@/lib/api-response'
import { getUserEffectivePermissions } from '@/lib/rbac'

export async function GET() {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ user: null })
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
        storeOwnerId: true,
        storeRole: true,
        avatar: true,
        shopSlug: true,
        shopBanner: true,
        shopBio: true,
        affiliateCode: true,
        affiliateBalance: true,
        affiliateCommissionRate: true,
        referredById: true,
        createdAt: true,
      },
    })
    if (!user) {
      return successResponse({ user: null })
    }
    const effective = await getUserEffectivePermissions(user.id)
    return successResponse({
      user: {
        ...toUserDTO(user),
        effectiveMenus: effective?.menus || [],
        effectiveRights: effective?.rights || [],
      },
    })
  } catch (e) {
    console.error('Me error:', e)
    return NextResponse.json({ user: null })
  }
}
