import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    let user = await db.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        storeName: true,
        affiliateCode: true,
        affiliateBalance: true,
        affiliateCommissionRate: true,
      },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Auto-generate affiliateCode if not present
    if (!user.affiliateCode) {
      const randomHex = Math.random().toString(36).substring(2, 7).toUpperCase()
      const newCode = `AFF-${randomHex}`
      await db.user.update({
        where: { id: user.id },
        data: { affiliateCode: newCode },
      })
      user.affiliateCode = newCode
    }

    // 1. Fetch referred users
    const referredUsers = await db.user.findMany({
      where: { referredById: user.id },
      select: {
        id: true,
        name: true,
        phone: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    })

    // Mask phone for privacy
    const maskedReferred = referredUsers.map((u) => ({
      ...u,
      phone: u.phone ? u.phone.slice(0, 3) + '****' + u.phone.slice(-3) : '',
    }))

    // 2. Fetch coupons assigned to this affiliate
    const assignedCoupons = await db.coupon.findMany({
      where: { affiliateId: user.id },
      select: {
        id: true,
        code: true,
        discountType: true,
        discountValue: true,
        minOrderAmount: true,
        usedCount: true,
        active: true,
        affiliateCommissionRate: true,
        categoryId: true,
        category: {
          select: { id: true, name: true },
        },
      },
    })

    // 3. Fetch earnings history
    const earnings = await db.affiliateEarning.findMany({
      where: { affiliateId: user.id },
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            total: true,
            subtotal: true,
            status: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    })

    // Calculate totals
    const totalEarnings = earnings.reduce((acc, curr) => acc + curr.amount, 0)
    const pendingEarnings = earnings
      .filter((e) => e.status === 'PENDING')
      .reduce((acc, curr) => acc + curr.amount, 0)
    const approvedEarnings = earnings
      .filter((e) => e.status === 'APPROVED')
      .reduce((acc, curr) => acc + curr.amount, 0)

    const host = req.headers.get('host') || 'localhost:3000'
    const protocol = req.headers.get('x-forwarded-proto') || 'http'
    const referralUrl = `${protocol}://${host}/?ref=${encodeURIComponent(user.affiliateCode)}`

    return NextResponse.json({
      ok: true,
      affiliate: {
        id: user.id,
        name: user.name,
        code: user.affiliateCode,
        balance: user.affiliateBalance || 0,
        commissionRate: user.affiliateCommissionRate || 5.0,
        referralUrl,
        totalReferred: referredUsers.length,
        totalEarnings: Math.round(totalEarnings * 100) / 100,
        pendingEarnings: Math.round(pendingEarnings * 100) / 100,
        approvedEarnings: Math.round(approvedEarnings * 100) / 100,
      },
      referredUsers: maskedReferred,
      assignedCoupons,
      earnings: earnings.map((e) => ({
        id: e.id,
        amount: e.amount,
        rate: e.rate,
        type: e.type,
        status: e.status,
        notes: e.notes,
        createdAt: e.createdAt,
        couponCode: e.couponCode,
        orderNumber: e.order?.orderNumber || null,
        orderTotal: e.order?.total || null,
      })),
    })
  } catch (error) {
    console.error('Affiliate fetch error:', error)
    return NextResponse.json({ error: 'Failed to fetch affiliate information' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json().catch(() => ({}))
    const { code } = body

    if (!code || typeof code !== 'string') {
      return NextResponse.json({ error: 'Affiliate code is required' }, { status: 400 })
    }

    const cleanCode = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '')
    if (cleanCode.length < 3 || cleanCode.length > 30) {
      return NextResponse.json({ error: 'Affiliate code must be between 3 and 30 characters' }, { status: 400 })
    }

    // Check uniqueness
    const existing = await db.user.findFirst({
      where: {
        affiliateCode: cleanCode,
        NOT: { id: session.userId },
      },
    })

    if (existing) {
      return NextResponse.json({ error: `Affiliate code '${cleanCode}' is already taken. Please choose another.` }, { status: 400 })
    }

    const updated = await db.user.update({
      where: { id: session.userId },
      data: { affiliateCode: cleanCode },
      select: { id: true, affiliateCode: true },
    })

    return NextResponse.json({
      ok: true,
      message: 'Affiliate code updated successfully',
      code: updated.affiliateCode,
    })
  } catch (error) {
    console.error('Update affiliate code error:', error)
    return NextResponse.json({ error: 'Failed to update affiliate code' }, { status: 500 })
  }
}

