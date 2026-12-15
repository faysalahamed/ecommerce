import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

function getMonthRange(monthStr?: string | null) {
  const now = new Date()
  let year = now.getFullYear()
  let month = now.getMonth() + 1 // 1-12
  if (monthStr && /^\d{4}-\d{2}$/.test(monthStr)) {
    const [y, m] = monthStr.split('-').map(Number)
    if (y >= 2020 && m >= 1 && m <= 12) {
      year = y
      month = m
    }
  }
  const start = new Date(year, month - 1, 1, 0, 0, 0, 0)
  const end = new Date(year, month, 1, 0, 0, 0, 0)
  const label = `${year}-${String(month).padStart(2, '0')}`
  return { start, end, label }
}

export async function GET(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const mode = req.nextUrl.searchParams.get('mode')
    const isAdmin = session.role === 'ADMIN'

    // Admin Management Mode: Referred Users List & Monthly Commission Sheet
    if (mode === 'admin') {
      if (!isAdmin) {
        return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
      }

      const monthParam = req.nextUrl.searchParams.get('month')
      const { start, end, label: monthLabel } = getMonthRange(monthParam)

      // 1. All referred users with their referrer and order counts
      const referredUsersRaw = await db.user.findMany({
        where: { referredById: { not: null } },
        select: {
          id: true,
          name: true,
          phone: true,
          email: true,
          createdAt: true,
          referredBy: {
            select: {
              id: true,
              name: true,
              phone: true,
              affiliateCode: true,
              affiliateCommissionRate: true,
            },
          },
          orders: {
            select: {
              id: true,
              status: true,
              refundStatus: true,
              total: true,
              subtotal: true,
              createdAt: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      })

      const referredUsersList = referredUsersRaw.map((u) => {
        const deliveredOrders = u.orders.filter(
          (o) =>
            o.status === 'DELIVERED' &&
            o.refundStatus !== 'APPROVED' &&
            o.refundStatus !== 'REFUNDED'
        )
        const returnedOrCancelled = u.orders.filter(
          (o) =>
            o.status === 'CANCELLED' ||
            o.refundStatus === 'APPROVED' ||
            o.refundStatus === 'REFUNDED'
        )
        const deliveredTotal = deliveredOrders.reduce((sum, o) => sum + Number(o.subtotal || o.total || 0), 0)
        return {
          id: u.id,
          name: u.name,
          phone: u.phone,
          email: u.email,
          createdAt: u.createdAt,
          referrer: u.referredBy,
          totalOrders: u.orders.length,
          deliveredOrders: deliveredOrders.length,
          returnedOrders: returnedOrCancelled.length,
          deliveredTotal: Math.round(deliveredTotal * 100) / 100,
        }
      })

      // 2. Monthly Commission Calculation Preview (only DELIVERED, non-returned orders in selected month)
      const monthOrders = await db.order.findMany({
        where: {
          affiliateId: { not: null },
          createdAt: { gte: start, lt: end },
        },
        include: {
          affiliate: {
            select: {
              id: true,
              name: true,
              phone: true,
              affiliateCode: true,
              affiliateCommissionRate: true,
              affiliateBalance: true,
            },
          },
          affiliateEarnings: true,
        },
        orderBy: { createdAt: 'desc' },
      })

      const agentMap = new Map<
        string,
        {
          affiliateId: string
          name: string
          phone: string
          code: string | null
          commissionRate: number
          currentBalance: number
          totalMonthOrders: number
          deliveredOrdersCount: number
          returnedOrdersCount: number
          eligibleOrdersCount: number
          eligibleSales: number
          eligibleCommission: number
          settledCommission: number
          reversedCommission: number
        }
      >()

      for (const order of monthOrders) {
        if (!order.affiliateId || !order.affiliate) continue
        if (!agentMap.has(order.affiliateId)) {
          agentMap.set(order.affiliateId, {
            affiliateId: order.affiliateId,
            name: order.affiliate.name,
            phone: order.affiliate.phone,
            code: order.affiliate.affiliateCode,
            commissionRate: order.affiliate.affiliateCommissionRate || 5.0,
            currentBalance: order.affiliate.affiliateBalance || 0,
            totalMonthOrders: 0,
            deliveredOrdersCount: 0,
            returnedOrdersCount: 0,
            eligibleOrdersCount: 0,
            eligibleSales: 0,
            eligibleCommission: 0,
            settledCommission: 0,
            reversedCommission: 0,
          })
        }
        const entry = agentMap.get(order.affiliateId)!
        entry.totalMonthOrders += 1

        const isReturnedOrCancelled =
          order.status === 'CANCELLED' ||
          order.refundStatus === 'APPROVED' ||
          order.refundStatus === 'REFUNDED'

        if (isReturnedOrCancelled) {
          entry.returnedOrdersCount += 1
          const revAmt = order.affiliateEarnings
            .filter((e) => e.status === 'REVERSED')
            .reduce((s, e) => s + e.amount, 0)
          entry.reversedCommission += revAmt
          continue
        }

        if (order.status === 'DELIVERED') {
          entry.deliveredOrdersCount += 1
          const existingApproved = order.affiliateEarnings.find((e) => e.status === 'APPROVED')
          if (existingApproved) {
            entry.settledCommission += existingApproved.amount
          } else {
            const pendingOrEligible = order.affiliateEarnings.find(
              (e) => e.status === 'PENDING' || e.status === 'ELIGIBLE'
            )
            const calcAmt =
              pendingOrEligible?.amount ?? Number(order.affiliateCommission || 0)
            if (calcAmt > 0) {
              entry.eligibleOrdersCount += 1
              entry.eligibleSales += Number(order.subtotal || 0)
              entry.eligibleCommission += calcAmt
            }
          }
        }
      }

      const monthlyAgents = Array.from(agentMap.values()).map((a) => ({
        ...a,
        eligibleSales: Math.round(a.eligibleSales * 100) / 100,
        eligibleCommission: Math.round(a.eligibleCommission * 100) / 100,
        settledCommission: Math.round(a.settledCommission * 100) / 100,
        reversedCommission: Math.round(a.reversedCommission * 100) / 100,
      }))

      return NextResponse.json({
        ok: true,
        month: monthLabel,
        referredUsersList,
        monthlyAgents,
      })
    }

    // Standard User / Agent Personal Referral View
    const user = await db.user.findUnique({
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
        referredBy: {
          select: {
            id: true,
            name: true,
            phone: true,
            affiliateCode: true,
          },
        },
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

    // 1. Fetch referred users with pagination & optional search
    const refPage = Math.max(1, Number(req.nextUrl.searchParams.get('refPage') || 1))
    const refLimit = Math.min(50, Math.max(1, Number(req.nextUrl.searchParams.get('refLimit') || 10)))
    const refSearch = (req.nextUrl.searchParams.get('refSearch') || '').trim()

    const refWhere: any = { referredById: user.id }
    if (refSearch) {
      refWhere.OR = [
        { name: { contains: refSearch, mode: 'insensitive' } },
        { phone: { contains: refSearch, mode: 'insensitive' } },
      ]
    }

    const [referredUsers, filteredReferredCount, totalReferredCount] = await Promise.all([
      db.user.findMany({
        where: refWhere,
        select: {
          id: true,
          name: true,
          phone: true,
          createdAt: true,
          _count: { select: { orders: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (refPage - 1) * refLimit,
        take: refLimit,
      }),
      db.user.count({ where: refWhere }),
      db.user.count({ where: { referredById: user.id } }),
    ])

    // Mask phone for privacy for non-admin
    const maskedReferred = referredUsers.map((u) => ({
      id: u.id,
      name: u.name,
      createdAt: u.createdAt,
      totalOrders: u._count?.orders || 0,
      phone: isAdmin
        ? u.phone
        : u.phone
          ? u.phone.slice(0, 3) + '****' + u.phone.slice(-3)
          : '',
    }))

    // 1b. Monthly Referral Orders (orders placed via this affiliate's referral code/link in selected month)
    const orderMonthParam = req.nextUrl.searchParams.get('orderMonth')
    const { start: oStart, end: oEnd, label: orderMonthLabel } = getMonthRange(orderMonthParam)
    const orderPage = Math.max(1, Number(req.nextUrl.searchParams.get('orderPage') || 1))
    const orderLimit = Math.min(50, Math.max(1, Number(req.nextUrl.searchParams.get('orderLimit') || 10)))
    const orderStatusFilter = (req.nextUrl.searchParams.get('orderStatus') || 'ALL').toUpperCase()

    const orderMonthWhere: any = {
      affiliateId: user.id,
      createdAt: { gte: oStart, lt: oEnd },
    }
    const orderPagedWhere: any = { ...orderMonthWhere }
    if (orderStatusFilter !== 'ALL') {
      orderPagedWhere.status = orderStatusFilter
    }

    const [allMonthOrders, pagedMonthOrders, filteredOrdersCount] = await Promise.all([
      db.order.findMany({
        where: orderMonthWhere,
        select: {
          id: true,
          status: true,
          refundStatus: true,
          subtotal: true,
          total: true,
          affiliateCommission: true,
          affiliateEarnings: { select: { amount: true, status: true } },
        },
      }),
      db.order.findMany({
        where: orderPagedWhere,
        include: {
          user: { select: { name: true, phone: true } },
          items: { select: { id: true, quantity: true } },
          affiliateEarnings: { select: { amount: true, status: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (orderPage - 1) * orderLimit,
        take: orderLimit,
      }),
      db.order.count({ where: orderPagedWhere }),
    ])

    let mDelivered = 0
    let mPending = 0
    let mReturned = 0
    let mSales = 0
    let mCommission = 0

    for (const o of allMonthOrders) {
      const isReturned =
        o.status === 'CANCELLED' || o.refundStatus === 'APPROVED' || o.refundStatus === 'REFUNDED'
      if (isReturned) {
        mReturned += 1
      } else if (o.status === 'DELIVERED') {
        mDelivered += 1
        mSales += Number(o.subtotal || o.total || 0)
        const earnAmt =
          o.affiliateEarnings.find((e) => e.status !== 'REVERSED')?.amount ??
          Number(o.affiliateCommission || 0)
        mCommission += earnAmt
      } else {
        mPending += 1
      }
    }

    const monthlyOrders = pagedMonthOrders.map((o) => {
      const activeEarning = o.affiliateEarnings.find((e) => e.status !== 'REVERSED')
      const reversedEarning = o.affiliateEarnings.find((e) => e.status === 'REVERSED')
      const itemsCount = o.items.reduce((s, it) => s + (it.quantity || 1), 0)
      return {
        id: o.id,
        orderNumber: o.orderNumber,
        createdAt: o.createdAt,
        customerName: o.user?.name || 'Customer',
        customerPhone: isAdmin
          ? o.user?.phone || ''
          : o.user?.phone
            ? o.user.phone.slice(0, 3) + '****' + o.user.phone.slice(-3)
            : '',
        itemsCount,
        subtotal: Number(o.subtotal || 0),
        total: Number(o.total || 0),
        status: o.status,
        refundStatus: o.refundStatus || 'NONE',
        commissionAmount: reversedEarning
          ? reversedEarning.amount
          : (activeEarning?.amount ?? Number(o.affiliateCommission || 0)),
        commissionStatus: reversedEarning
          ? 'REVERSED'
          : activeEarning?.status || (o.status === 'DELIVERED' ? 'ELIGIBLE' : 'PENDING'),
      }
    })

    // 2. Fetch coupons assigned to this affiliate (hide commission rate from non-admin)
    const assignedCouponsRaw = await db.coupon.findMany({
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

    const assignedCoupons = assignedCouponsRaw.map((c) => ({
      ...c,
      affiliateCommissionRate: isAdmin ? c.affiliateCommissionRate : undefined,
    }))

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
            refundStatus: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    })

    const approvedEarnings = earnings
      .filter((e) => e.status === 'APPROVED' || e.status === 'PAID')
      .reduce((acc, curr) => acc + curr.amount, 0)
    const pendingEarnings = earnings
      .filter((e) => e.status === 'PENDING' || e.status === 'ELIGIBLE')
      .reduce((acc, curr) => acc + curr.amount, 0)
    const reversedEarnings = earnings
      .filter((e) => e.status === 'REVERSED')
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
        // IMPORTANT: Do NOT expose commissionRate percentage to referral users!
        ...(isAdmin ? { commissionRate: user.affiliateCommissionRate || 5.0 } : {}),
        referralUrl,
        totalReferred: totalReferredCount,
        referredBy: user.referredBy
          ? {
              id: user.referredBy.id,
              name: user.referredBy.name,
              affiliateCode: user.referredBy.affiliateCode,
              phone: isAdmin
                ? user.referredBy.phone
                : user.referredBy.phone
                  ? user.referredBy.phone.slice(0, 3) + '****' + user.referredBy.phone.slice(-3)
                  : '',
            }
          : null,
        totalEarnings: Math.round(approvedEarnings * 100) / 100,
        pendingEarnings: Math.round(pendingEarnings * 100) / 100,
        approvedEarnings: Math.round(approvedEarnings * 100) / 100,
        reversedEarnings: Math.round(reversedEarnings * 100) / 100,
      },
      referredUsers: maskedReferred,
      referredPagination: {
        page: refPage,
        limit: refLimit,
        total: filteredReferredCount,
        totalPages: Math.max(1, Math.ceil(filteredReferredCount / refLimit)),
      },
      monthlyOrders,
      monthlyOrdersSummary: {
        month: orderMonthLabel,
        totalOrders: allMonthOrders.length,
        deliveredOrders: mDelivered,
        pendingOrders: mPending,
        returnedOrders: mReturned,
        totalSales: Math.round(mSales * 100) / 100,
        commission: Math.round(mCommission * 100) / 100,
      },
      ordersPagination: {
        page: orderPage,
        limit: orderLimit,
        total: filteredOrdersCount,
        totalPages: Math.max(1, Math.ceil(filteredOrdersCount / orderLimit)),
      },
      assignedCoupons,
      earnings: earnings.map((e) => ({
        id: e.id,
        amount: e.amount,
        ...(isAdmin ? { rate: e.rate } : {}),
        type: e.type,
        status: e.status,
        notes: isAdmin ? e.notes : e.notes?.replace(/\(\d+(\.\d+)?%\)/g, '').trim(),
        createdAt: e.createdAt,
        couponCode: e.couponCode,
        orderNumber: e.order?.orderNumber || null,
        orderTotal: e.order?.total || null,
        orderStatus: e.order?.status || null,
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

    // Admin Action: Calculate & Settle Monthly Commission (only DELIVERED, non-returned orders)
    if (body.action === 'calculate_monthly') {
      if (session.role !== 'ADMIN') {
        return NextResponse.json({ error: 'Only Admin can calculate monthly commission' }, { status: 403 })
      }

      const { start, end, label: monthLabel } = getMonthRange(body.month)

      const eligibleOrders = await db.order.findMany({
        where: {
          affiliateId: { not: null },
          status: 'DELIVERED',
          NOT: {
            refundStatus: { in: ['APPROVED', 'REFUNDED'] },
          },
          createdAt: { gte: start, lt: end },
        },
        include: {
          affiliate: {
            select: { id: true, affiliateCommissionRate: true },
          },
          affiliateEarnings: true,
        },
      })

      let settledCount = 0
      let totalCredited = 0

      await db.$transaction(async (tx) => {
        for (const order of eligibleOrders) {
          if (!order.affiliateId || !order.affiliate) continue

          const alreadySettledOrReversed = order.affiliateEarnings.some(
            (e) => e.status === 'APPROVED' || e.status === 'PAID' || e.status === 'REVERSED'
          )
          if (alreadySettledOrReversed) continue

          const existingEarning = order.affiliateEarnings.find(
            (e) => e.status === 'PENDING' || e.status === 'ELIGIBLE'
          )

          const rate = existingEarning?.rate ?? 0
          const amount =
            existingEarning?.amount ?? Number(order.affiliateCommission || 0)

          if (amount <= 0) continue

          if (existingEarning) {
            await tx.affiliateEarning.update({
              where: { id: existingEarning.id },
              data: {
                status: 'APPROVED',
                notes: `Monthly settlement (${monthLabel}) for delivered order #${order.orderNumber}`,
              },
            })
          } else {
            await tx.affiliateEarning.create({
              data: {
                affiliateId: order.affiliateId,
                referredUserId: order.userId,
                orderId: order.id,
                amount,
                rate,
                type: 'ORDER_COMMISSION',
                status: 'APPROVED',
                notes: `Monthly settlement (${monthLabel}) for delivered order #${order.orderNumber}`,
              },
            })
          }

          await tx.user.update({
            where: { id: order.affiliateId },
            data: { affiliateBalance: { increment: amount } },
          })

          settledCount += 1
          totalCredited += amount
        }
      })

      return NextResponse.json({
        ok: true,
        month: monthLabel,
        settledCount,
        totalCredited: Math.round(totalCredited * 100) / 100,
        message:
          settledCount > 0
            ? `Settled ${settledCount} delivered order(s) for ${monthLabel} (৳${(Math.round(totalCredited * 100) / 100).toLocaleString()} credited)`
            : `No unsettled delivered orders found for ${monthLabel}`,
      })
    }

    // Default Action: Update user's custom affiliate code
    const { code } = body
    if (!code || typeof code !== 'string') {
      return NextResponse.json({ error: 'Affiliate code is required' }, { status: 400 })
    }

    const cleanCode = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '')
    if (cleanCode.length < 3 || cleanCode.length > 30) {
      return NextResponse.json({ error: 'Affiliate code must be between 3 and 30 characters' }, { status: 400 })
    }

    const existing = await db.user.findFirst({
      where: {
        affiliateCode: cleanCode,
        NOT: { id: session.userId },
      },
    })

    if (existing) {
      return NextResponse.json(
        { error: `Affiliate code '${cleanCode}' is already taken. Please choose another.` },
        { status: 400 }
      )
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
    console.error('Affiliate POST error:', error)
    return NextResponse.json({ error: 'Failed to process affiliate action' }, { status: 500 })
  }
}
