import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { DEFAULT_ATTAR_CONFIG } from '@/lib/bundle-defaults'
import { BundleVariantOption, BundleDiscountTier } from '@/types/bundle'

export async function GET(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session || (session.role !== 'ADMIN' && session.role !== 'ORDER_MANAGER')) {
      return NextResponse.json({ error: 'Unauthorized access' }, { status: 401 })
    }

    let records = await db.bundleConfig.findMany({
      orderBy: { createdAt: 'desc' },
    })

    // Auto-seed default Attar bundle if no bundle exists yet
    if (records.length === 0) {
      const created = await db.bundleConfig.create({
        data: {
          slug: DEFAULT_ATTAR_CONFIG.slug,
          title: DEFAULT_ATTAR_CONFIG.title,
          subtitle: DEFAULT_ATTAR_CONFIG.subtitle,
          bannerImage: DEFAULT_ATTAR_CONFIG.bannerImage,
          isActive: DEFAULT_ATTAR_CONFIG.isActive,
          unitName: DEFAULT_ATTAR_CONFIG.unitName,
          unitSingular: DEFAULT_ATTAR_CONFIG.unitSingular,
          unitPlural: DEFAULT_ATTAR_CONFIG.unitPlural,
          variants: JSON.stringify(DEFAULT_ATTAR_CONFIG.variants),
          minItems: DEFAULT_ATTAR_CONFIG.minItems,
          maxItems: DEFAULT_ATTAR_CONFIG.maxItems,
          minOrderAmount: DEFAULT_ATTAR_CONFIG.minOrderAmount || 0,
          tiers: JSON.stringify(DEFAULT_ATTAR_CONFIG.tiers),
          productSelectionMode: DEFAULT_ATTAR_CONFIG.productSelectionMode,
          categorySlug: DEFAULT_ATTAR_CONFIG.categorySlug,
        },
      })
      records = [created]
    }

    const configs = records.map((r) => ({
      ...r,
      variants: typeof r.variants === 'string' ? JSON.parse(r.variants) : r.variants,
      tiers: typeof r.tiers === 'string' ? JSON.parse(r.tiers) : r.tiers,
      productIds: r.productIds ? (typeof r.productIds === 'string' ? JSON.parse(r.productIds) : r.productIds) : [],
    }))

    return NextResponse.json({ ok: true, configs })
  } catch (err: any) {
    console.error('Error fetching bundle configs:', err)
    return NextResponse.json({ error: 'Failed to fetch bundle configurations' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin permission required' }, { status: 403 })
    }

    const body = await req.json()
    const {
      title,
      slug,
      subtitle,
      bannerImage,
      isActive = true,
      unitName = 'ml',
      unitSingular = 'Bottle',
      unitPlural = 'Bottles',
      variants = [],
      minItems = 3,
      maxItems = 12,
      minOrderAmount = 0,
      tiers = [],
      productSelectionMode = 'CATEGORY',
      categorySlug,
      productIds = [],
    } = body

    if (!title || !title.trim()) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 })
    }

    const cleanSlug = (slug || title)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')

    // Check slug uniqueness
    const existing = await db.bundleConfig.findUnique({
      where: { slug: cleanSlug },
    })
    if (existing) {
      return NextResponse.json({ error: `A bundle configuration with slug "${cleanSlug}" already exists` }, { status: 400 })
    }

    if (!Array.isArray(variants) || variants.length === 0) {
      return NextResponse.json({ error: 'At least one variant option (e.g. 3ml) is required' }, { status: 400 })
    }

    const created = await db.bundleConfig.create({
      data: {
        title: title.trim(),
        slug: cleanSlug,
        subtitle: subtitle?.trim() || null,
        bannerImage: bannerImage?.trim() || null,
        isActive: Boolean(isActive),
        unitName: unitName.trim() || 'ml',
        unitSingular: unitSingular.trim() || 'Bottle',
        unitPlural: unitPlural.trim() || 'Bottles',
        variants: JSON.stringify(variants),
        minItems: Number(minItems) || 1,
        maxItems: maxItems ? Number(maxItems) : null,
        minOrderAmount: minOrderAmount ? Number(minOrderAmount) : 0,
        tiers: JSON.stringify(tiers || []),
        productSelectionMode: productSelectionMode === 'MANUAL' ? 'MANUAL' : 'CATEGORY',
        categorySlug: categorySlug?.trim() || null,
        productIds: productIds && productIds.length > 0 ? JSON.stringify(productIds) : null,
      },
    })

    return NextResponse.json({
      ok: true,
      config: {
        ...created,
        variants: JSON.parse(created.variants),
        tiers: JSON.parse(created.tiers),
        productIds: created.productIds ? JSON.parse(created.productIds) : [],
      },
    })
  } catch (err: any) {
    console.error('Error creating bundle config:', err)
    return NextResponse.json({ error: err.message || 'Failed to create bundle configuration' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin permission required' }, { status: 403 })
    }

    const body = await req.json()
    const { id, ...data } = body
    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 })
    }

    const updateData: any = {}
    if (data.title !== undefined) updateData.title = data.title.trim()
    if (data.subtitle !== undefined) updateData.subtitle = data.subtitle?.trim() || null
    if (data.bannerImage !== undefined) updateData.bannerImage = data.bannerImage?.trim() || null
    if (data.isActive !== undefined) updateData.isActive = Boolean(data.isActive)
    if (data.unitName !== undefined) updateData.unitName = data.unitName.trim()
    if (data.unitSingular !== undefined) updateData.unitSingular = data.unitSingular.trim()
    if (data.unitPlural !== undefined) updateData.unitPlural = data.unitPlural.trim()
    if (data.minItems !== undefined) updateData.minItems = Number(data.minItems)
    if (data.maxItems !== undefined) updateData.maxItems = data.maxItems ? Number(data.maxItems) : null
    if (data.minOrderAmount !== undefined) updateData.minOrderAmount = Number(data.minOrderAmount) || 0
    if (data.productSelectionMode !== undefined) updateData.productSelectionMode = data.productSelectionMode
    if (data.categorySlug !== undefined) updateData.categorySlug = data.categorySlug?.trim() || null

    if (data.variants !== undefined) {
      updateData.variants = JSON.stringify(data.variants)
    }
    if (data.tiers !== undefined) {
      updateData.tiers = JSON.stringify(data.tiers)
    }
    if (data.productIds !== undefined) {
      updateData.productIds = data.productIds && data.productIds.length > 0 ? JSON.stringify(data.productIds) : null
    }

    const updated = await db.bundleConfig.update({
      where: { id },
      data: updateData,
    })

    return NextResponse.json({
      ok: true,
      config: {
        ...updated,
        variants: JSON.parse(updated.variants),
        tiers: JSON.parse(updated.tiers),
        productIds: updated.productIds ? JSON.parse(updated.productIds) : [],
      },
    })
  } catch (err: any) {
    console.error('Error updating bundle config:', err)
    return NextResponse.json({ error: err.message || 'Failed to update bundle configuration' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin permission required' }, { status: 403 })
    }

    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')
    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 })
    }

    await db.bundleConfig.delete({
      where: { id },
    })

    return NextResponse.json({ ok: true })
  } catch (err: any) {
    console.error('Error deleting bundle config:', err)
    return NextResponse.json({ error: 'Failed to delete bundle configuration' }, { status: 500 })
  }
}

