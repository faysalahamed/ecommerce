import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await getSession()
    const { searchParams } = new URL(req.url)
    const activeOnly = searchParams.get('activeOnly') === 'true'
    const listAffiliates = searchParams.get('listAffiliates') === 'true'

    // Return list of available users/affiliates for coupon assignment
    if (listAffiliates) {
      if (!session || !['ADMIN', 'ORDER_MANAGER', 'RETAILER'].includes(session.role)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
      }
      const affiliates = await db.user.findMany({
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          storeName: true,
          affiliateCode: true,
          affiliateCommissionRate: true,
        },
        orderBy: { name: 'asc' },
      })
      return NextResponse.json({ ok: true, affiliates })
    }

    // If caller wants public active voucher coupons (e.g. for product page or checkout voucher picker)
    if (activeOnly || !session || session.role === 'CUSTOMER') {
      const now = new Date()
      const coupons = await db.coupon.findMany({
        where: {
          active: true,
          OR: [
            { endDate: null },
            { endDate: { gte: now } },
          ],
        },
        select: {
          id: true,
          code: true,
          discountType: true,
          discountValue: true,
          minOrderAmount: true,
          maxDiscount: true,
          endDate: true,
          usageLimit: true,
          usedCount: true,
          categoryId: true,
          category: {
            select: { id: true, name: true, slug: true },
          },
          affiliate: {
            select: { id: true, name: true, affiliateCode: true },
          },
        },
        orderBy: { discountValue: 'desc' },
      })
      return NextResponse.json({ ok: true, coupons })
    }

    // Admin sees all coupons
    const where: any = {}
    if (session.role === 'RETAILER') {
      where.OR = [
        { affiliateId: session.userId },
        { affiliateId: null },
      ]
    }

    const coupons = await db.coupon.findMany({
      where,
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        affiliate: {
          select: {
            id: true,
            name: true,
            storeName: true,
            affiliateCode: true,
            phone: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ ok: true, coupons })
  } catch (error) {
    console.error('Fetch coupons error:', error)
    return NextResponse.json({ error: 'Failed to fetch coupons' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session || !['ADMIN', 'ORDER_MANAGER', 'RETAILER'].includes(session.role)) {
      return NextResponse.json({ error: 'Unauthorized to create coupons' }, { status: 403 })
    }

    const body = await req.json()
    const {
      code,
      discountType = 'PERCENTAGE',
      discountValue,
      minOrderAmount = 0,
      maxDiscount,
      startDate,
      endDate,
      usageLimit,
      affiliateId,
      affiliateCommissionRate,
      categoryId,
    } = body

    if (!code || typeof code !== 'string' || code.trim().length < 2) {
      return NextResponse.json({ error: 'Valid coupon code is required (min 2 chars)' }, { status: 400 })
    }

    const cleanCode = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '')
    const val = Number(discountValue)
    if (isNaN(val) || val <= 0) {
      return NextResponse.json({ error: 'Discount value must be greater than 0' }, { status: 400 })
    }

    if (discountType === 'PERCENTAGE' && val > 100) {
      return NextResponse.json({ error: 'Percentage discount cannot exceed 100%' }, { status: 400 })
    }

    // Check code uniqueness
    const existing = await db.coupon.findUnique({ where: { code: cleanCode } })
    if (existing) {
      return NextResponse.json({ error: `Coupon code '${cleanCode}' already exists` }, { status: 400 })
    }

    // Validate categoryId if provided
    let validCategoryId: string | null = null
    if (categoryId && categoryId !== 'ALL') {
      const cat = await db.category.findUnique({ where: { id: categoryId } })
      if (!cat) {
        return NextResponse.json({ error: 'Selected category does not exist' }, { status: 400 })
      }
      validCategoryId = cat.id
    }

    // Validate affiliateId if provided
    let validAffiliateId: string | null = null
    if (affiliateId && affiliateId !== 'NONE') {
      const aff = await db.user.findUnique({ where: { id: affiliateId } })
      if (!aff) {
        return NextResponse.json({ error: 'Selected affiliate user does not exist' }, { status: 400 })
      }
      validAffiliateId = aff.id
    }

    const coupon = await db.coupon.create({
      data: {
        code: cleanCode,
        discountType: discountType === 'FIXED' ? 'FIXED' : 'PERCENTAGE',
        discountValue: val,
        minOrderAmount: Number(minOrderAmount) || 0,
        maxDiscount: maxDiscount ? Number(maxDiscount) : null,
        startDate: startDate ? new Date(startDate) : new Date(),
        endDate: endDate ? new Date(endDate) : null,
        usageLimit: usageLimit ? Number(usageLimit) : null,
        active: true,
        categoryId: validCategoryId,
        affiliateId: validAffiliateId,
        affiliateCommissionRate: affiliateCommissionRate ? Number(affiliateCommissionRate) : null,
      },
      include: {
        category: {
          select: { id: true, name: true, slug: true },
        },
        affiliate: {
          select: { id: true, name: true, affiliateCode: true, phone: true },
        },
      },
    })

    return NextResponse.json({
      ok: true,
      message: 'Coupon created successfully',
      coupon,
    }, { status: 201 })
  } catch (error) {
    console.error('Create coupon error:', error)
    return NextResponse.json({ error: 'Failed to create coupon' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session || !['ADMIN', 'ORDER_MANAGER', 'RETAILER'].includes(session.role)) {
      return NextResponse.json({ error: 'Unauthorized to update coupons' }, { status: 403 })
    }

    const body = await req.json()
    const {
      id,
      active,
      discountValue,
      discountType,
      minOrderAmount,
      maxDiscount,
      endDate,
      usageLimit,
      affiliateId,
      affiliateCommissionRate,
      categoryId,
    } = body

    if (!id) {
      return NextResponse.json({ error: 'Coupon ID is required' }, { status: 400 })
    }

    const existing = await db.coupon.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Coupon not found' }, { status: 404 })
    }

    const updateData: any = {}
    if (active !== undefined) updateData.active = Boolean(active)
    if (discountValue !== undefined) updateData.discountValue = Number(discountValue)
    if (discountType !== undefined) updateData.discountType = discountType
    if (minOrderAmount !== undefined) updateData.minOrderAmount = Number(minOrderAmount)
    if (maxDiscount !== undefined) updateData.maxDiscount = maxDiscount ? Number(maxDiscount) : null
    if (endDate !== undefined) updateData.endDate = endDate ? new Date(endDate) : null
    if (usageLimit !== undefined) updateData.usageLimit = usageLimit ? Number(usageLimit) : null
    if (categoryId !== undefined) {
      updateData.categoryId = (categoryId && categoryId !== 'ALL') ? categoryId : null
    }
    if (affiliateId !== undefined) {
      updateData.affiliateId = (affiliateId && affiliateId !== 'NONE') ? affiliateId : null
    }
    if (affiliateCommissionRate !== undefined) {
      updateData.affiliateCommissionRate = affiliateCommissionRate ? Number(affiliateCommissionRate) : null
    }

    const updated = await db.coupon.update({
      where: { id },
      data: updateData,
      include: {
        category: {
          select: { id: true, name: true, slug: true },
        },
        affiliate: {
          select: { id: true, name: true, affiliateCode: true, phone: true },
        },
      },
    })

    return NextResponse.json({
      ok: true,
      message: 'Coupon updated successfully',
      coupon: updated,
    })
  } catch (error) {
    console.error('Update coupon error:', error)
    return NextResponse.json({ error: 'Failed to update coupon' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session || !['ADMIN'].includes(session.role)) {
      return NextResponse.json({ error: 'Only admins can delete coupons' }, { status: 403 })
    }

    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')
    if (!id) {
      return NextResponse.json({ error: 'Coupon ID is required' }, { status: 400 })
    }

    await db.coupon.delete({ where: { id } })

    return NextResponse.json({ ok: true, message: 'Coupon deleted successfully' })
  } catch (error) {
    console.error('Delete coupon error:', error)
    return NextResponse.json({ error: 'Failed to delete coupon' }, { status: 500 })
  }
}

