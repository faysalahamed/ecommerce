import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const { code, subtotal = 0, items = [] } = body

    if (!code || typeof code !== 'string') {
      return NextResponse.json({ valid: false, error: 'Promo code is required' }, { status: 400 })
    }

    const cleanCode = code.trim().toUpperCase()
    const numericSubtotal = Number(subtotal) || 0

    const coupon = await db.coupon.findUnique({
      where: { code: cleanCode },
      include: {
        category: {
          select: { id: true, name: true, slug: true },
        },
        affiliate: {
          select: { id: true, name: true, affiliateCode: true },
        },
      },
    })

    if (!coupon) {
      return NextResponse.json({ valid: false, error: `Invalid promo code '${cleanCode}'` }, { status: 404 })
    }

    if (!coupon.active) {
      return NextResponse.json({ valid: false, error: 'This promo code is currently inactive' }, { status: 400 })
    }

    const now = new Date()
    if (coupon.startDate && new Date(coupon.startDate) > now) {
      return NextResponse.json({ valid: false, error: 'This promo code is not yet valid' }, { status: 400 })
    }

    if (coupon.endDate && new Date(coupon.endDate) < now) {
      return NextResponse.json({ valid: false, error: 'This promo code has expired' }, { status: 400 })
    }

    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
      return NextResponse.json({ valid: false, error: 'This promo code has reached its maximum usage limit' }, { status: 400 })
    }

    // Category restriction validation & eligible subtotal calculation
    let baseAmountForDiscount = numericSubtotal
    let eligibleCategoryItemsCount = 0

    if (coupon.categoryId) {
      const catName = coupon.category?.name || 'assigned'

      if (Array.isArray(items) && items.length > 0) {
        // Collect all product IDs in cart to check their category
        const rawProductIds: string[] = []
        for (const it of items) {
          if (it.productId) rawProductIds.push(it.productId)
          if (it.bundleItems && Array.isArray(it.bundleItems)) {
            for (const sub of it.bundleItems) {
              if (sub.productId) rawProductIds.push(sub.productId)
            }
          }
        }

        const uniqueIds = Array.from(new Set(rawProductIds))
        const dbProducts = await db.product.findMany({
          where: { id: { in: uniqueIds } },
          select: { id: true, categoryId: true },
        })
        const productCategoryMap = new Map(dbProducts.map((p) => [p.id, p.categoryId]))

        let eligibleSum = 0
        for (const it of items) {
          const qty = Number(it.quantity) || 1
          if (it.isBundle) {
            const subItems = Array.isArray(it.bundleItems) ? it.bundleItems : []
            const isMatch = subItems.some((s: any) => productCategoryMap.get(s.productId) === coupon.categoryId)
            if (isMatch) {
              eligibleSum += (Number(it.bundlePrice) || 0) * qty
              eligibleCategoryItemsCount++
            }
          } else {
            const prodCatId = it.categoryId || it.product?.categoryId || productCategoryMap.get(it.productId)
            if (prodCatId === coupon.categoryId) {
              const unitPrice = Number(it.price !== undefined ? it.price : it.product?.price) || 0
              eligibleSum += unitPrice * qty
              eligibleCategoryItemsCount++
            }
          }
        }

        if (eligibleSum <= 0) {
          return NextResponse.json({
            valid: false,
            error: `Promo code '${cleanCode}' is only valid for items in the '${catName}' category. No eligible items found in your cart.`,
          }, { status: 400 })
        }

        baseAmountForDiscount = eligibleSum
      }
    }

    // Check minOrderAmount against the eligible amount
    if (coupon.minOrderAmount && baseAmountForDiscount < coupon.minOrderAmount) {
      const catText = coupon.categoryId ? ` for '${coupon.category?.name}' items` : ''
      return NextResponse.json({
        valid: false,
        error: `Minimum order amount of ৳${coupon.minOrderAmount} required${catText} to apply this code (current: ৳${baseAmountForDiscount})`,
      }, { status: 400 })
    }

    // Calculate discount amount
    let discount = 0
    if (coupon.discountType === 'PERCENTAGE') {
      discount = (baseAmountForDiscount * coupon.discountValue) / 100
      if (coupon.maxDiscount && discount > coupon.maxDiscount) {
        discount = coupon.maxDiscount
      }
    } else {
      // FIXED
      discount = Math.min(baseAmountForDiscount, coupon.discountValue)
    }

    discount = Math.round(discount * 100) / 100

    const targetNotice = coupon.category ? ` on ${coupon.category.name} items` : ''

    return NextResponse.json({
      valid: true,
      message: `Promo code '${cleanCode}' applied successfully! (${discount}% discount${targetNotice})`,
      discount,
      eligibleSubtotal: baseAmountForDiscount,
      coupon: {
        id: coupon.id,
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        minOrderAmount: coupon.minOrderAmount,
        maxDiscount: coupon.maxDiscount,
        categoryId: coupon.categoryId,
        categoryName: coupon.category?.name || null,
        affiliateId: coupon.affiliateId,
        affiliateName: coupon.affiliate?.name || null,
        affiliateCode: coupon.affiliate?.affiliateCode || null,
      },
    })
  } catch (error) {
    console.error('Coupon validation error:', error)
    return NextResponse.json({ valid: false, error: 'Failed to validate promo code' }, { status: 500 })
  }
}

