import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { checkServerRight } from '@/lib/rbac'
import { getEffectiveRetailerId } from '@/lib/store-staff-server'
import { successResponse, errorResponse } from '@/lib/api-response'

async function hasPosAccess(session: { userId: string; role: string } | null) {
  if (!session) return false
  if (['ADMIN', 'ORDER_MANAGER', 'RETAILER'].includes(session.role)) return true
  const check = await checkServerRight(session.userId, 'orders.manage')
  return check.allowed
}

export async function GET(req: NextRequest) {
  try {
    const session = await getSession()
    if (!(await hasPosAccess(session))) {
      return errorResponse('POS access required', 403)
    }

    // Customer lookup by phone number for instant POS auto-fill
    const lookupPhone = (req.nextUrl.searchParams.get('lookupPhone') || '').trim()
    if (lookupPhone) {
      const digits = lookupPhone.replace(/\D/g, '')
      if (digits.length < 6) {
        return successResponse({ found: false, customer: null })
      }
      const tail = digits.length >= 10 ? digits.slice(-10) : digits

      const matchedUser = await db.user.findFirst({
        where: {
          OR: [
            { phone: lookupPhone },
            { phone: digits },
            { phone: { endsWith: tail } },
          ],
        },
        select: {
          id: true,
          name: true,
          phone: true,
          address: true,
        },
      })

      if (matchedUser) {
        return successResponse({
          found: true,
          customer: {
            id: matchedUser.id,
            name: matchedUser.name,
            phone: matchedUser.phone,
            address: matchedUser.address || '',
            source: 'USER',
          },
        })
      }

      const matchedOrder = await db.order.findFirst({
        where: {
          OR: [
            { phone: lookupPhone },
            { phone: digits },
            { phone: { endsWith: tail } },
          ],
        },
        orderBy: { createdAt: 'desc' },
        select: {
          userId: true,
          recipientName: true,
          phone: true,
          address: true,
        },
      })

      if (matchedOrder) {
        const cleanAddr = (matchedOrder.address || '')
          .replace(/\[(Channel|Hub|Area):[^\]]+\]/g, '')
          .trim()
        return successResponse({
          found: true,
          customer: {
            id: matchedOrder.userId || null,
            name:
              matchedOrder.recipientName && matchedOrder.recipientName !== 'Walk-in Customer'
                ? matchedOrder.recipientName
                : '',
            phone: matchedOrder.phone,
            address: cleanAddr === 'In-Store POS' ? '' : cleanAddr,
            source: 'ORDER',
          },
        })
      }

      return successResponse({ found: false, customer: null })
    }

    const startOfToday = new Date()
    startOfToday.setHours(0, 0, 0, 0)

    const where: Record<string, unknown> = {
      orderNumber: { startsWith: 'POS-' },
    }
    if (session?.role === 'RETAILER') {
      const effectiveRetailerId = await getEffectiveRetailerId(session.userId)
      where.items = { some: { product: { retailerId: effectiveRetailerId } } }
    }

    const [recentOrders, todayAgg] = await Promise.all([
      db.order.findMany({
        where,
        include: { items: true },
        orderBy: { createdAt: 'desc' },
        take: 15,
      }),
      db.order.aggregate({
        where: {
          ...where,
          createdAt: { gte: startOfToday },
          status: { not: 'CANCELLED' },
        },
        _count: { id: true },
        _sum: { total: true },
      }),
    ])

    return successResponse({
      recentOrders,
      todayCount: todayAgg._count.id || 0,
      todayRevenue: todayAgg._sum.total || 0,
    })
  } catch (e) {
    console.error('POS orders GET error:', e)
    return errorResponse('Failed to fetch POS orders', 500)
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session || !(await hasPosAccess(session))) {
      return errorResponse('POS access required', 403)
    }

    const body = await req.json().catch(() => ({}))
    const {
      items,
      warehouseId,
      customerId,
      customerName,
      customerPhone,
      customerAddress,
      paymentMethod = 'CASH',
      paymentRef,
      couponCode,
      manualDiscount = 0,
      cashReceived,
    } = body as {
      items?: { productId: string; quantity: number }[]
      warehouseId?: string | null
      customerId?: string | null
      customerName?: string
      customerPhone?: string
      customerAddress?: string
      paymentMethod?: string
      paymentRef?: string | null
      couponCode?: string | null
      manualDiscount?: number
      cashReceived?: number
    }

    if (!Array.isArray(items) || items.length === 0) {
      return errorResponse('Cart is empty', 400)
    }

    const productIds = items.map((i) => i.productId).filter(Boolean)
    const products = await db.product.findMany({
      where: { id: { in: productIds } },
    })
    const productMap = new Map(products.map((p) => [p.id, p]))

    let subtotal = 0
    const orderItemsData: {
      productId: string
      name: string
      price: number
      image: string
      quantity: number
    }[] = []

    for (const item of items) {
      const qty = Math.max(1, Math.floor(Number(item.quantity) || 0))
      const product = productMap.get(item.productId)
      if (!product) {
        return errorResponse('One or more products were not found', 404)
      }
      const effectiveRetailerId =
        session.role === 'RETAILER' ? await getEffectiveRetailerId(session.userId) : null
      if (session.role === 'RETAILER' && product.retailerId !== effectiveRetailerId) {
        return errorResponse(`You can only sell your own store's products (${product.name})`, 403)
      }
      if (product.stock < qty) {
        return errorResponse(
          `Insufficient stock for "${product.name}" (available: ${product.stock})`,
          400
        )
      }

      let image = ''
      try {
        const imgs = JSON.parse(product.images || '[]')
        image = Array.isArray(imgs) && imgs[0] ? String(imgs[0]) : ''
      } catch {
        image = ''
      }

      subtotal += product.price * qty
      orderItemsData.push({
        productId: product.id,
        name: product.name,
        price: product.price,
        image,
        quantity: qty,
      })
    }

    // Coupon discount
    let couponDiscount = 0
    let appliedCouponCode: string | null = null
    if (couponCode && String(couponCode).trim()) {
      const cleanCode = String(couponCode).trim().toUpperCase()
      const coupon = await db.coupon.findUnique({ where: { code: cleanCode } })
      if (!coupon || !coupon.active) {
        return errorResponse('Invalid or inactive coupon code', 400)
      }
      if (coupon.endDate && new Date(coupon.endDate) < new Date()) {
        return errorResponse('Coupon has expired', 400)
      }
      if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
        return errorResponse('Coupon usage limit reached', 400)
      }
      if (subtotal < coupon.minOrderAmount) {
        return errorResponse(
          `Minimum order of ৳${coupon.minOrderAmount} required for this coupon`,
          400
        )
      }
      if (coupon.discountType === 'PERCENTAGE') {
        couponDiscount = (subtotal * coupon.discountValue) / 100
        if (coupon.maxDiscount && couponDiscount > coupon.maxDiscount) {
          couponDiscount = coupon.maxDiscount
        }
      } else {
        couponDiscount = coupon.discountValue
      }
      appliedCouponCode = coupon.code
    }

    const extraDiscount = Math.max(0, Number(manualDiscount) || 0)
    const discount = Math.min(subtotal, Math.round(couponDiscount + extraDiscount))
    const total = Math.max(0, Math.round(subtotal - discount))

    const orderNumber = `POS-${Date.now().toString(36).toUpperCase()}`
    const targetUserId = customerId || session.userId
    const finalCustomerName = (customerName || 'Walk-in Customer').trim()
    const finalCustomerPhone = (customerPhone || '00000000000').trim()
    const normalizedMethod = ['CASH', 'CARD', 'BKASH', 'NAGAD'].includes(
      String(paymentMethod).toUpperCase()
    )
      ? String(paymentMethod).toUpperCase()
      : 'CASH'

    const order = await db.order.create({
      data: {
        userId: targetUserId,
        orderNumber,
        subtotal,
        shipping: 0,
        discount,
        couponCode: appliedCouponCode,
        total,
        status: 'DELIVERED',
        paymentStatus: 'PAID',
        paymentMethod: normalizedMethod,
        paymentRef: paymentRef ? String(paymentRef).trim() : null,
        address: customerAddress && customerAddress.trim() ? customerAddress.trim() : 'In-Store POS',
        phone: finalCustomerPhone,
        recipientName: finalCustomerName,
        items: {
          create: orderItemsData,
        },
      },
      include: { items: true },
    })

    if (appliedCouponCode) {
      await db.coupon
        .update({
          where: { code: appliedCouponCode },
          data: { usedCount: { increment: 1 } },
        })
        .catch(() => {})
    }

    // Deduct stock & record warehouse inventory logs
    const activeWarehouses = await db.warehouse.findMany({
      where: { isActive: true },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
    })
    const preferredWarehouse =
      (warehouseId ? activeWarehouses.find((w) => w.id === warehouseId) : undefined) ||
      activeWarehouses.find((w) => w.isDefault) ||
      activeWarehouses[0]

    for (const orderIt of order.items) {
      if (!orderIt.productId) continue
      const invRows = await db.productInventory.findMany({
        where: { productId: orderIt.productId },
        include: { warehouse: true },
        orderBy: { quantity: 'desc' },
      })

      const chosenInv =
        (preferredWarehouse
          ? invRows.find(
              (r) => r.warehouseId === preferredWarehouse.id && r.quantity >= orderIt.quantity
            )
          : undefined) ||
        invRows.find((r) => r.warehouse.isActive && r.quantity >= orderIt.quantity) ||
        invRows[0]

      if (chosenInv) {
        const newQty = Math.max(0, chosenInv.quantity - orderIt.quantity)
        await db.productInventory
          .update({
            where: { id: chosenInv.id },
            data: { quantity: newQty },
          })
          .catch(() => {})

        await db.orderItem
          .update({
            where: { id: orderIt.id },
            data: {
              warehouseId: chosenInv.warehouseId,
              warehouseName: chosenInv.warehouse.name,
            },
          })
          .catch(() => {})

        await db.inventoryLog
          .create({
            data: {
              productId: orderIt.productId,
              warehouseId: chosenInv.warehouseId,
              type: 'POS_SALE',
              quantityChange: -orderIt.quantity,
              balanceAfter: newQty,
              reference: `POS #${orderNumber}`,
              performedBy: session.name,
            },
          })
          .catch(() => {})
      }

      await db.product
        .update({
          where: { id: orderIt.productId },
          data: {
            stock: { decrement: orderIt.quantity },
            soldCount: { increment: orderIt.quantity },
          },
        })
        .catch(() => {})
    }

    const numericCash = Number(cashReceived) || 0
    const changeDue =
      normalizedMethod === 'CASH' && numericCash > total ? numericCash - total : 0

    return successResponse(
      {
        order,
        receipt: {
          orderNumber: order.orderNumber,
          createdAt: order.createdAt,
          cashier: session.name,
          customerName: finalCustomerName,
          customerPhone: finalCustomerPhone,
          paymentMethod: normalizedMethod,
          subtotal,
          discount,
          couponCode: appliedCouponCode,
          total,
          cashReceived: normalizedMethod === 'CASH' ? numericCash || total : total,
          changeDue,
          items: order.items,
        },
      },
      201
    )
  } catch (e) {
    console.error('POS orders POST error:', e)
    return errorResponse('Failed to complete POS sale', 500)
  }
}
