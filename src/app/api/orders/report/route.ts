import { NextRequest } from 'next/server'
import { Prisma } from '@prisma/client'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { checkServerRight } from '@/lib/rbac'
import { getEffectiveRetailerId } from '@/lib/store-staff-server'
import { successResponse, errorResponse } from '@/lib/api-response'

function startOfDay(d: Date): Date {
  const copy = new Date(d)
  copy.setHours(0, 0, 0, 0)
  return copy
}

function endOfDay(d: Date): Date {
  const copy = new Date(d)
  copy.setHours(23, 59, 59, 999)
  return copy
}

export async function GET(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session) return errorResponse('Unauthorized', 401)

    const isStaff = ['ADMIN', 'ORDER_MANAGER', 'RETAILER'].includes(session.role)
    if (!isStaff) {
      const check = await checkServerRight(session.userId, 'orders.manage')
      if (!check.allowed) {
        return errorResponse('Forbidden: Report access required', 403)
      }
    }

    const { searchParams } = new URL(req.url)
    const period = (searchParams.get('period') || 'monthly').toLowerCase()
    const fromParam = searchParams.get('from')
    const toParam = searchParams.get('to')

    const now = new Date()
    let rangeStart: Date
    let rangeEnd: Date = endOfDay(now)

    if (period === 'daily') {
      rangeStart = startOfDay(now)
    } else if (period === 'weekly') {
      const d = new Date(now)
      d.setDate(d.getDate() - 6)
      rangeStart = startOfDay(d)
    } else if (period === 'custom' && (fromParam || toParam)) {
      const parsedFrom = fromParam ? new Date(fromParam) : new Date(now.getFullYear(), now.getMonth(), 1)
      const parsedTo = toParam ? new Date(toParam) : now
      if (Number.isNaN(parsedFrom.getTime()) || Number.isNaN(parsedTo.getTime())) {
        return errorResponse('Invalid date range', 400)
      }
      rangeStart = startOfDay(parsedFrom)
      rangeEnd = endOfDay(parsedTo)
    } else {
      // monthly (current month start -> today)
      rangeStart = startOfDay(new Date(now.getFullYear(), now.getMonth(), 1))
    }

    const effectiveRetailerId =
      session.role === 'RETAILER' ? await getEffectiveRetailerId(session.userId) : null

    const where: Prisma.OrderWhereInput = {
      createdAt: {
        gte: rangeStart,
        lte: rangeEnd,
      },
    }

    if (effectiveRetailerId) {
      where.items = {
        some: {
          product: { retailerId: effectiveRetailerId },
        },
      }
    }

    const orders = await db.order.findMany({
      where,
      include: {
        items: {
          include: {
            product: { select: { retailerId: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    let totalRevenue = 0
    let activeOrdersCount = 0
    let totalItemsSold = 0
    let posOrdersCount = 0
    let onlineOrdersCount = 0

    const statusBreakdown: Record<string, number> = {
      PENDING: 0,
      CONFIRMED: 0,
      SHIPPED: 0,
      DELIVERED: 0,
      CANCELLED: 0,
    }
    const paymentBreakdown: Record<string, { count: number; amount: number }> = {}
    const dayMap = new Map<string, { label: string; orders: number; revenue: number; items: number }>()

    const reportOrders = orders.map((ord) => {
      // If retailer, scope item list & revenue to their store's items
      const relevantItems = effectiveRetailerId
        ? ord.items.filter((it) => it.product?.retailerId === effectiveRetailerId)
        : ord.items

      const sellerItemsSubtotal = relevantItems.reduce(
        (s, it) => s + it.price * it.quantity,
        0
      )
      const orderAmount = effectiveRetailerId
        ? relevantItems.length === ord.items.length
          ? ord.total
          : sellerItemsSubtotal
        : ord.total
      const itemCount = relevantItems.reduce((s, it) => s + it.quantity, 0)

      statusBreakdown[ord.status] = (statusBreakdown[ord.status] || 0) + 1

      if (ord.status !== 'CANCELLED') {
        activeOrdersCount += 1
        totalRevenue += orderAmount
        totalItemsSold += itemCount

        if (ord.orderNumber.startsWith('POS-')) posOrdersCount += 1
        else onlineOrdersCount += 1

        const pm = ord.paymentMethod || 'COD'
        if (!paymentBreakdown[pm]) paymentBreakdown[pm] = { count: 0, amount: 0 }
        paymentBreakdown[pm].count += 1
        paymentBreakdown[pm].amount += orderAmount

        const dayKey = ord.createdAt.toISOString().slice(0, 10)
        const existingDay = dayMap.get(dayKey) || {
          label: dayKey,
          orders: 0,
          revenue: 0,
          items: 0,
        }
        existingDay.orders += 1
        existingDay.revenue += orderAmount
        existingDay.items += itemCount
        dayMap.set(dayKey, existingDay)
      }

      return {
        id: ord.id,
        orderNumber: ord.orderNumber,
        createdAt: ord.createdAt.toISOString(),
        recipientName: ord.recipientName,
        phone: ord.phone,
        status: ord.status,
        paymentMethod: ord.paymentMethod,
        paymentStatus: ord.paymentStatus,
        itemCount,
        amount: orderAmount,
        isPos: ord.orderNumber.startsWith('POS-'),
      }
    })

    const timeline = Array.from(dayMap.values()).sort((a, b) =>
      a.label.localeCompare(b.label)
    )

    return successResponse({
      period,
      rangeStart: rangeStart.toISOString(),
      rangeEnd: rangeEnd.toISOString(),
      summary: {
        totalOrders: orders.length,
        activeOrdersCount,
        totalRevenue,
        totalItemsSold,
        averageOrderValue: activeOrdersCount > 0 ? Math.round(totalRevenue / activeOrdersCount) : 0,
        posOrdersCount,
        onlineOrdersCount,
      },
      statusBreakdown,
      paymentBreakdown,
      timeline,
      orders: reportOrders,
    })
  } catch (e) {
    console.error('Order report GET error:', e)
    const msg =
      process.env.NODE_ENV !== 'production' && e instanceof Error
        ? `Failed to generate order report: ${e.message}`
        : 'Failed to generate order report'
    return errorResponse(msg, 500)
  }
}
