import { NextRequest } from 'next/server'
import { Prisma } from '@prisma/client'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { getEffectiveRetailerId } from '@/lib/store-staff-server'
import { CreateOrderSchema, UpdateOrderSchema, toOrderDTO } from '@/lib/dto'
import {
  successResponse,
  errorResponse,
  validationErrorResponse,
} from '@/lib/api-response'

// GET — list orders for current user (or all if admin)
export async function GET() {
  try {
    const session = await getSession()
    if (!session) return successResponse({ orders: [] })

    const where: Prisma.OrderWhereInput = {}
    if (session.role === 'CUSTOMER') {
      where.userId = session.userId
    } else if (session.role === 'RETAILER') {
      // Orders containing products owned by this retailer (or store owner)
      const effectiveRetailerId = await getEffectiveRetailerId(session.userId)
      where.items = { some: { product: { retailerId: effectiveRetailerId } } }
    }
    // ADMIN sees all orders

    const orders = await db.order.findMany({
      where,
      include: {
        items: true,
        user: { select: { name: true, email: true, phone: true, address: true } },
      },
      orderBy: { createdAt: 'desc' },
    })

    return successResponse({ orders: orders.map(toOrderDTO) })
  } catch (e) {
    console.error('Orders GET error:', e)
    return successResponse({ orders: [] })
  }
}

// POST — create order with DTO validation
export async function POST(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session) return errorResponse('Please login first', 401)

    const body = await req.json().catch(() => ({}))
    const validation = CreateOrderSchema.safeParse(body)
    if (!validation.success) {
      return validationErrorResponse(validation.error)
    }

    const {
      items,
      recipientName,
      phone,
      address,
      paymentMethod,
      deliveryChannel = 'HOME_DELIVERY',
      deliveryLocation,
      deliveryHubName,
      shipping: clientShipping,
      couponCode: rawCouponCode,
      discount: clientDiscount,
      affiliateCode: clientAffiliateCode,
    } = validation.data

    // Validate products and compute totals (supporting both regular products & bundles)
    const regularItems = items.filter((i) => !i.isBundle && i.productId)
    const regularProductIds = regularItems.map((i) => i.productId as string)
    const products = regularProductIds.length > 0
      ? await db.product.findMany({ where: { id: { in: regularProductIds } } })
      : []

    if (products.length !== regularProductIds.length) {
      return errorResponse('Some products in your order no longer exist', 400)
    }

    const orderItems = items.map((i) => {
      if (i.isBundle) {
        let parsedSubItems: any[] = []
        if (i.bundleItems) {
          parsedSubItems = typeof i.bundleItems === 'string' ? JSON.parse(i.bundleItems) : i.bundleItems
        }
        const firstImg = (parsedSubItems[0]?.image) ||
          'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=400&q=80'
        const unitPrice = Number(i.bundlePrice || 0)
        const originalPrice = Number(i.bundleOriginalPrice || unitPrice)
        const discAmount = Math.max(0, (originalPrice - unitPrice) * (Number(i.quantity) || 1))

        return {
          productId: null,
          name: i.bundleName || 'Custom Package',
          price: unitPrice,
          image: firstImg,
          quantity: Number(i.quantity) || 1,
          isBundle: true,
          bundleConfigId: i.bundleConfigId || null,
          bundleDiscountPercent: Number(i.bundleDiscountPercent) || 0,
          bundleDiscountAmount: discAmount,
          bundleItems: typeof i.bundleItems === 'string' ? i.bundleItems : JSON.stringify(i.bundleItems || []),
        }
      }

      const p = products.find((pr) => pr.id === i.productId)!
      let firstImage = ''
      try {
        const parsed = JSON.parse(p.images)
        firstImage = Array.isArray(parsed) ? parsed[0] || '' : ''
      } catch {
        firstImage = p.images || ''
      }

      return {
        productId: p.id,
        name: p.name,
        price: p.price,
        image: firstImage,
        quantity: i.quantity,
        isBundle: false,
        bundleConfigId: null,
        bundleDiscountPercent: 0,
        bundleDiscountAmount: 0,
        bundleItems: null,
      }
    })

    const subtotal = orderItems.reduce((s, i) => s + i.price * i.quantity, 0)

    // Coupon validation & discount computation
    let couponDiscount = 0
    let validatedCouponCode: string | null = null
    let linkedAffiliateId: string | null = null
    let couponAffiliateRate: number | null = null

    if (rawCouponCode && rawCouponCode.trim()) {
      const cleanCode = rawCouponCode.trim().toUpperCase()
      const foundCoupon = await db.coupon.findUnique({
        where: { code: cleanCode },
        include: {
          category: true,
          affiliate: true,
        },
      })

      if (foundCoupon && foundCoupon.active) {
        const now = new Date()
        const isNotExpired = !foundCoupon.endDate || new Date(foundCoupon.endDate) >= now
        const isStarted = !foundCoupon.startDate || new Date(foundCoupon.startDate) <= now
        const hasUses = !foundCoupon.usageLimit || foundCoupon.usedCount < foundCoupon.usageLimit

        // Determine eligible subtotal for category-restricted coupons
        let eligibleSubtotal = subtotal
        let hasCategoryConstraint = false

        if (foundCoupon.categoryId) {
          hasCategoryConstraint = true
          eligibleSubtotal = 0

          for (const item of items) {
            const qty = Number(item.quantity) || 1
            if (item.isBundle) {
              let parsedSubItems: any[] = []
              if (item.bundleItems) {
                parsedSubItems = typeof item.bundleItems === 'string' ? JSON.parse(item.bundleItems) : item.bundleItems
              }
              const subProductIds = parsedSubItems.map((s: any) => s.productId).filter(Boolean)
              if (subProductIds.length > 0) {
                const subProds = await db.product.findMany({
                  where: { id: { in: subProductIds } },
                  select: { id: true, categoryId: true },
                })
                const isMatch = subProds.some((p) => p.categoryId === foundCoupon.categoryId)
                if (isMatch) {
                  eligibleSubtotal += (Number(item.bundlePrice) || 0) * qty
                }
              }
            } else {
              const p = products.find((pr) => pr.id === item.productId)
              if (p && p.categoryId === foundCoupon.categoryId) {
                eligibleSubtotal += p.price * qty
              }
            }
          }
        }

        const meetsCategory = !hasCategoryConstraint || eligibleSubtotal > 0
        const meetsMin = !foundCoupon.minOrderAmount || eligibleSubtotal >= foundCoupon.minOrderAmount

        if (isNotExpired && isStarted && hasUses && meetsCategory && meetsMin) {
          validatedCouponCode = foundCoupon.code
          linkedAffiliateId = foundCoupon.affiliateId || null
          couponAffiliateRate = foundCoupon.affiliateCommissionRate || null

          if (foundCoupon.discountType === 'PERCENTAGE') {
            couponDiscount = (eligibleSubtotal * foundCoupon.discountValue) / 100
            if (foundCoupon.maxDiscount && couponDiscount > foundCoupon.maxDiscount) {
              couponDiscount = foundCoupon.maxDiscount
            }
          } else {
            couponDiscount = Math.min(eligibleSubtotal, foundCoupon.discountValue)
          }

          couponDiscount = Math.round(couponDiscount * 100) / 100

          // Increment coupon usedCount
          await db.coupon.update({
            where: { id: foundCoupon.id },
            data: { usedCount: { increment: 1 } },
          })
        }
      }
    }

    // Fallback to client verified discount if coupon matched
    if (!couponDiscount && clientDiscount && clientDiscount > 0 && validatedCouponCode) {
      couponDiscount = clientDiscount
    }

    // Determine affiliate tracking
    let affiliateIdForOrder: string | null = linkedAffiliateId
    let affiliateCommissionAmount: number = 0
    let affiliateCommissionRate: number = 0

    // If coupon had no affiliate, check if user was referred or provided affiliateCode
    if (!affiliateIdForOrder) {
      const currentUser = await db.user.findUnique({
        where: { id: session.userId },
        select: { referredById: true },
      })

      if (currentUser?.referredById) {
        affiliateIdForOrder = currentUser.referredById
      } else if (clientAffiliateCode && clientAffiliateCode.trim()) {
        const affUser = await db.user.findFirst({
          where: { affiliateCode: clientAffiliateCode.trim().toUpperCase() },
          select: { id: true },
        })
        if (affUser && affUser.id !== session.userId) {
          affiliateIdForOrder = affUser.id
        }
      }
    }

    // Calculate affiliate commission ONLY on profit (sellingPrice - purchasePrice)
    // using each product's individual affiliateProfitPercent (differs product to product)
    if (affiliateIdForOrder && affiliateIdForOrder !== session.userId) {
      let totalProfitCommission = 0
      let totalEligibleProfit = 0

      for (const orderItem of orderItems) {
        const qty = Number(orderItem.quantity) || 1
        if (orderItem.isBundle) {
          // If bundle, check sub-items or bundle products if any
          let subs: Array<{ productId?: string; quantity?: number }> = []
          try {
            subs =
              typeof orderItem.bundleItems === 'string'
                ? JSON.parse(orderItem.bundleItems)
                : Array.isArray(orderItem.bundleItems)
                  ? orderItem.bundleItems
                  : []
          } catch {
            subs = []
          }
          if (subs.length > 0) {
            const subIds = subs.map((s) => s.productId).filter((id): id is string => Boolean(id))
            const subProds =
              subIds.length > 0
                ? await db.product.findMany({
                    where: { id: { in: subIds } },
                    select: { id: true, price: true, purchasePrice: true, affiliateProfitPercent: true },
                  })
                : []
            for (const sub of subs) {
              const sp = subProds.find((x) => x.id === sub.productId)
              if (!sp || !sp.purchasePrice || !sp.affiliateProfitPercent || sp.affiliateProfitPercent <= 0) continue
              const subQty = (Number(sub.quantity) || 1) * qty
              const unitProfit = Math.max(0, Number(sp.price) - Number(sp.purchasePrice))
              if (unitProfit > 0) {
                totalEligibleProfit += unitProfit * subQty
                totalProfitCommission += unitProfit * subQty * (Number(sp.affiliateProfitPercent) / 100)
              }
            }
          }
        } else if (orderItem.productId) {
          const prod = products.find((p) => p.id === orderItem.productId)
          if (
            prod &&
            prod.purchasePrice !== null &&
            prod.purchasePrice !== undefined &&
            prod.affiliateProfitPercent &&
            prod.affiliateProfitPercent > 0
          ) {
            const unitProfit = Math.max(0, Number(orderItem.price) - Number(prod.purchasePrice))
            if (unitProfit > 0) {
              totalEligibleProfit += unitProfit * qty
              totalProfitCommission += unitProfit * qty * (Number(prod.affiliateProfitPercent) / 100)
            }
          }
        }
      }

      affiliateCommissionAmount = Math.round(totalProfitCommission * 100) / 100
      affiliateCommissionRate =
        totalEligibleProfit > 0
          ? Math.round(((affiliateCommissionAmount / totalEligibleProfit) * 100) * 100) / 100
          : 0
    }

    // Calculate shipping based on delivery channel & location
    let shipping = 90 // default home delivery is 90 BDT
    if (clientShipping !== undefined && clientShipping >= 0) {
      shipping = clientShipping
    } else if (deliveryChannel === 'DELIVERY_HUB') {
      shipping = 40
    } else {
      shipping = 90
    }

    // Free delivery on orders >= 1500 BDT
    if (subtotal >= 1500) {
      shipping = 0
    }

    const total = Math.max(0, subtotal - couponDiscount + shipping)

    const orderNumber = 'DZ' + Date.now().toString().slice(-8)

    // Embed structured channel and hub metadata in address string
    const channelTag = `[Channel: ${deliveryChannel}]`
    const hubTag = deliveryHubName ? `[Hub: ${deliveryHubName}] ` : ''
    const locationTag = deliveryLocation ? `[Area: ${deliveryLocation}] ` : ''
    const formattedAddress = `${channelTag} ${hubTag}${locationTag}${address}`.trim()

    // COD orders start as PENDING; online-paid orders start as CONFIRMED
    const order = await db.order.create({
      data: {
        userId: session.userId,
        orderNumber,
        subtotal,
        shipping,
        discount: couponDiscount,
        couponCode: validatedCouponCode,
        affiliateId: affiliateIdForOrder,
        affiliateCommission: affiliateCommissionAmount > 0 ? affiliateCommissionAmount : undefined,
        total,
        status: paymentMethod === 'COD' ? 'PENDING' : 'CONFIRMED',
        paymentStatus: paymentMethod === 'COD' ? 'UNPAID' : 'PAID',
        paymentMethod,
        paymentRef: paymentMethod !== 'COD' ? 'PAY-' + orderNumber : null,
        address: formattedAddress,
        phone,
        recipientName,
        items: { create: orderItems },
      },
      include: {
        items: true,
        user: { select: { name: true, email: true, phone: true, address: true } },
      },
    })

    // Record affiliate earnings as PENDING (only DELIVERED orders become eligible; Admin settles monthly)
    if (affiliateIdForOrder && affiliateCommissionAmount > 0) {
      await db.affiliateEarning.create({
        data: {
          affiliateId: affiliateIdForOrder,
          referredUserId: session.userId,
          orderId: order.id,
          couponCode: validatedCouponCode,
          amount: affiliateCommissionAmount,
          rate: affiliateCommissionRate,
          type: validatedCouponCode ? 'PROMO_USAGE' : 'ORDER_COMMISSION',
          status: 'PENDING',
          notes: `Pending delivery for order #${orderNumber}`,
        },
      })
    }

    // Decrement stock & increment soldCount (syncing with ProductInventory + InventoryLog); remove items from cart
    const activeWarehouses = await db.warehouse.findMany({
      where: { isActive: true },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
    })
    const preferredWarehouse =
      activeWarehouses.find(
        (w) =>
          (deliveryHubName && w.name.toLowerCase().includes(deliveryHubName.toLowerCase())) ||
          (deliveryLocation && w.location?.toLowerCase() === deliveryLocation.toLowerCase())
      ) ||
      activeWarehouses.find((w) => w.isDefault) ||
      activeWarehouses[0]

    await Promise.all(
      order.items.map(async (orderIt) => {
        if (orderIt.isBundle) {
          let subs: any[] = []
          try {
            subs = typeof orderIt.bundleItems === 'string' ? JSON.parse(orderIt.bundleItems) : orderIt.bundleItems || []
          } catch {
            subs = []
          }
          for (const sub of subs) {
            if (sub.productId) {
              const decQty = (sub.quantity || 1) * (orderIt.quantity || 1)
              await db.product.update({
                where: { id: sub.productId },
                data: {
                  stock: { decrement: decQty },
                  soldCount: { increment: decQty },
                },
              }).catch(() => {})
            }
          }
        } else if (orderIt.productId) {
          // Pick best warehouse inventory row
          const invRows = await db.productInventory.findMany({
            where: { productId: orderIt.productId },
            include: { warehouse: true },
            orderBy: { quantity: 'desc' },
          })

          let chosenInv =
            (preferredWarehouse
              ? invRows.find((r) => r.warehouseId === preferredWarehouse.id && r.quantity >= orderIt.quantity)
              : undefined) ||
            invRows.find((r) => r.warehouse.isActive && r.quantity >= orderIt.quantity) ||
            invRows[0]

          if (chosenInv) {
            const newQty = Math.max(0, chosenInv.quantity - orderIt.quantity)
            await db.productInventory.update({
              where: { id: chosenInv.id },
              data: { quantity: newQty },
            }).catch(() => {})

            await db.orderItem.update({
              where: { id: orderIt.id },
              data: {
                warehouseId: chosenInv.warehouseId,
                warehouseName: chosenInv.warehouse.name,
              },
            }).catch(() => {})

            await db.inventoryLog.create({
              data: {
                productId: orderIt.productId,
                warehouseId: chosenInv.warehouseId,
                type: 'ORDER_DISPATCH',
                quantityChange: -orderIt.quantity,
                balanceAfter: newQty,
                reference: `Order #${orderNumber}`,
                performedBy: session.name,
              },
            }).catch(() => {})
          }

          await db.product.update({
            where: { id: orderIt.productId },
            data: {
              stock: { decrement: orderIt.quantity },
              soldCount: { increment: orderIt.quantity },
            },
          }).catch(() => {})
        }
      })
    )

    await db.cartItem.deleteMany({ where: { userId: session.userId } })

    return successResponse(
      { order: toOrderDTO(order) },
      201
    )
  } catch (e) {
    console.error('Orders POST error:', e)
    return errorResponse('Failed to place order', 500)
  }
}

// PUT — update order status (admin, order manager, or customer cancelling pending order)
export async function PUT(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return errorResponse('Please login first', 401)
    }

    const body = await req.json().catch(() => ({}))
    const validation = UpdateOrderSchema.safeParse(body)
    if (!validation.success) {
      return validationErrorResponse(validation.error)
    }

    const {
      orderId,
      status,
      paymentStatus,
      deliveryChannel,
      deliveryLocation,
      deliveryHubName,
      shipping: newShipping,
      address: newAddress,
      cancelReason,
      refundStatus,
    } = validation.data

    const existingOrder = await db.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    })
    if (!existingOrder) return errorResponse('Order not found', 404)

    const isStaff = ['ADMIN', 'ORDER_MANAGER'].includes(session.role)
    const isOwner = existingOrder.userId === session.userId

    if (!isStaff && !isOwner) {
      return errorResponse('Unauthorized to update this order', 403)
    }

    const data: Prisma.OrderUpdateInput = {}

    // Customer rules:
    if (!isStaff && isOwner) {
      // 1. Customer cancellation before confirmation
      if (status === 'CANCELLED') {
        if (existingOrder.status !== 'PENDING') {
          return errorResponse(
            'Order has already been confirmed or shipped and cannot be cancelled directly. You may request a refund/return instead.',
            400
          )
        }

        data.status = 'CANCELLED'
        data.cancelReason = cancelReason || 'Cancelled by customer before confirmation'

        // If online paid, process refund status
        if (existingOrder.paymentStatus === 'PAID') {
          data.paymentStatus = 'REFUNDED'
          data.refundStatus = 'REFUNDED'
        } else {
          data.paymentStatus = 'UNPAID'
          data.refundStatus = 'NONE'
        }

        // Restore product stock and decrease soldCount
        await Promise.all(
          existingOrder.items
            .filter((it) => Boolean(it.productId))
            .map((it) =>
              db.product.update({
                where: { id: it.productId! },
                data: {
                  stock: { increment: it.quantity },
                  soldCount: { decrement: it.quantity },
                },
              })
            )
        )
      } else if (refundStatus === 'REQUESTED') {
        // 2. Customer refund/return request after order is confirmed/delivered
        data.refundStatus = 'REQUESTED'
        if (cancelReason) data.cancelReason = cancelReason
      } else {
        return errorResponse('Customers can only cancel pending orders or request a refund/return', 403)
      }
    } else {
      // Staff (ADMIN, ORDER_MANAGER) rules:
      if (status) {
        const allowedTransitions: Record<string, string[]> = {
          PENDING: ['CONFIRMED', 'CANCELLED'],
          CONFIRMED: ['SHIPPED', 'CANCELLED'],
          SHIPPED: ['DELIVERED', 'CANCELLED'],
          DELIVERED: [],
          CANCELLED: [],
        }

        if (status === existingOrder.status) {
          if (status === 'CONFIRMED') {
            return errorResponse('Order is already confirmed and cannot be reconfirmed.', 400)
          }
          return errorResponse(`Order is already ${existingOrder.status}.`, 400)
        }

        const allowedNext = allowedTransitions[existingOrder.status] ?? []
        if (!allowedNext.includes(status)) {
          if (status === 'CONFIRMED') {
            return errorResponse(
              `Only pending orders can be confirmed (current status: ${existingOrder.status}).`,
              400
            )
          }
          if (status === 'SHIPPED') {
            return errorResponse(
              existingOrder.status === 'PENDING'
                ? 'Order must be confirmed before it can be shipped.'
                : `Only confirmed orders can be shipped (current status: ${existingOrder.status}).`,
              400
            )
          }
          if (status === 'DELIVERED') {
            return errorResponse(
              `Only shipped orders can be marked as delivered (current status: ${existingOrder.status}).`,
              400
            )
          }
          return errorResponse(
            `Invalid order status transition from ${existingOrder.status} to ${status}.`,
            400
          )
        }

        data.status = status
        // If staff cancels order and it wasn't cancelled before, restore stock (to warehouse + product)
        if (status === 'CANCELLED' && existingOrder.status !== 'CANCELLED') {
          await Promise.all(
            existingOrder.items
              .filter((it) => Boolean(it.productId))
              .map(async (it) => {
                if (it.warehouseId) {
                  const inv = await db.productInventory.findUnique({
                    where: { productId_warehouseId: { productId: it.productId!, warehouseId: it.warehouseId } },
                  })
                  if (inv) {
                    const restoredQty = inv.quantity + it.quantity
                    await db.productInventory.update({
                      where: { id: inv.id },
                      data: { quantity: restoredQty },
                    })
                    await db.inventoryLog.create({
                      data: {
                        productId: it.productId!,
                        warehouseId: it.warehouseId,
                        type: 'ORDER_RESTORE',
                        quantityChange: it.quantity,
                        balanceAfter: restoredQty,
                        reference: `Cancelled Order #${existingOrder.orderNumber}`,
                        performedBy: session.name,
                      },
                    })
                  }
                }
                return db.product.update({
                  where: { id: it.productId! },
                  data: {
                    stock: { increment: it.quantity },
                    soldCount: { decrement: it.quantity },
                  },
                })
              })
          )
        }
      }
      if (paymentStatus) data.paymentStatus = paymentStatus
      if (cancelReason !== undefined) data.cancelReason = cancelReason
      if (refundStatus !== undefined) data.refundStatus = refundStatus

      // Re-assign dispatch Warehouse / Hub before shipping (if provided by staff)
      const dispatchWarehouseId = typeof body.dispatchWarehouseId === 'string' ? body.dispatchWarehouseId : undefined
      if (dispatchWarehouseId && ['PENDING', 'CONFIRMED'].includes(existingOrder.status)) {
        const targetWh = await db.warehouse.findUnique({ where: { id: dispatchWarehouseId } })
        if (targetWh) {
          for (const it of existingOrder.items) {
            if (!it.productId || it.warehouseId === targetWh.id) continue
            // Restore to old warehouse if any
            if (it.warehouseId) {
              const oldInv = await db.productInventory.findUnique({
                where: { productId_warehouseId: { productId: it.productId, warehouseId: it.warehouseId } },
              })
              if (oldInv) {
                const bal = oldInv.quantity + it.quantity
                await db.productInventory.update({ where: { id: oldInv.id }, data: { quantity: bal } })
                await db.inventoryLog.create({
                  data: {
                    productId: it.productId,
                    warehouseId: it.warehouseId,
                    type: 'ORDER_RESTORE',
                    quantityChange: it.quantity,
                    balanceAfter: bal,
                    reference: `Reassigned Order #${existingOrder.orderNumber}`,
                    performedBy: session.name,
                  },
                })
              }
            }
            // Deduct from new warehouse
            const newInv = await db.productInventory.findUnique({
              where: { productId_warehouseId: { productId: it.productId, warehouseId: targetWh.id } },
            })
            const newBal = Math.max(0, (newInv?.quantity || 0) - it.quantity)
            await db.productInventory.upsert({
              where: { productId_warehouseId: { productId: it.productId, warehouseId: targetWh.id } },
              update: { quantity: newBal },
              create: { productId: it.productId, warehouseId: targetWh.id, quantity: newBal, reorderLevel: 5 },
            })
            await db.inventoryLog.create({
              data: {
                productId: it.productId,
                warehouseId: targetWh.id,
                type: 'ORDER_DISPATCH',
                quantityChange: -it.quantity,
                balanceAfter: newBal,
                reference: `Assigned Order #${existingOrder.orderNumber}`,
                performedBy: session.name,
              },
            })
            await db.orderItem.update({
              where: { id: it.id },
              data: { warehouseId: targetWh.id, warehouseName: targetWh.name },
            })
          }
        }
      }

      // Update shipping & total if provided
      if (newShipping !== undefined) {
        data.shipping = newShipping
        data.total = Number(existingOrder.subtotal) + Number(newShipping)
      }

      // Format new address with channel and hub tags if modified
      if (deliveryChannel || deliveryLocation || deliveryHubName || newAddress) {
        const channel = deliveryChannel || (existingOrder.address.includes('DELIVERY_HUB') ? 'DELIVERY_HUB' : 'HOME_DELIVERY')
        const channelTag = `[Channel: ${channel}]`
        const hubTag = deliveryHubName ? `[Hub: ${deliveryHubName}] ` : ''
        const locationTag = deliveryLocation ? `[Area: ${deliveryLocation}] ` : ''
        const rawAddr = newAddress || existingOrder.address.replace(/\[(Channel|Hub|Area):[^\]]+\]/g, '').trim()
        data.address = `${channelTag} ${hubTag}${locationTag}${rawAddr}`.trim()
      }
    }

    const updated = await db.order.update({
      where: { id: orderId },
      data,
      include: {
        items: true,
        user: { select: { name: true, email: true, phone: true, address: true } },
      },
    })

    // Affiliate Commission Lifecycle Sync:
    // 1. Only DELIVERED orders become ELIGIBLE for monthly settlement
    if (updated.status === 'DELIVERED' && existingOrder.status !== 'DELIVERED') {
      await db.affiliateEarning.updateMany({
        where: { orderId: updated.id, status: 'PENDING' },
        data: {
          status: 'ELIGIBLE',
          notes: `Delivered order #${updated.orderNumber} — eligible for monthly settlement`,
        },
      })
    }

    // 2. If order is CANCELLED or RETURNED/REFUNDED, reverse/clawback commission from agent
    const isOrderCancelledOrReturned =
      updated.status === 'CANCELLED' ||
      updated.refundStatus === 'APPROVED' ||
      updated.refundStatus === 'REFUNDED'

    if (isOrderCancelledOrReturned) {
      const activeEarnings = await db.affiliateEarning.findMany({
        where: {
          orderId: updated.id,
          status: { in: ['PENDING', 'ELIGIBLE', 'APPROVED'] },
        },
      })

      for (const earning of activeEarnings) {
        if (earning.status === 'APPROVED' && earning.amount > 0) {
          await db.user.update({
            where: { id: earning.affiliateId },
            data: { affiliateBalance: { decrement: earning.amount } },
          })
        }
        await db.affiliateEarning.update({
          where: { id: earning.id },
          data: {
            status: 'REVERSED',
            notes: `Reversed due to order ${updated.status === 'CANCELLED' ? 'cancellation' : 'return/refund'} (#${updated.orderNumber})`,
          },
        })
      }
    }

    return successResponse({ order: toOrderDTO(updated) })
  } catch (e) {
    console.error('Orders PUT error:', e)
    return errorResponse('Failed to update order', 500)
  }
}
