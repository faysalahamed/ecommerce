import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { DEFAULT_ATTAR_CONFIG } from '@/lib/bundle-defaults'

interface Props {
  params: Promise<{ slug: string }>
}

export async function GET(req: NextRequest, { params }: Props) {
  try {
    const { slug } = await params
    const cleanSlug = decodeURIComponent(slug).toLowerCase().trim()

    let record = await db.bundleConfig.findFirst({
      where: {
        OR: [{ slug: cleanSlug }, { id: cleanSlug }],
      },
    })

    // Auto-create default Attar bundle if matching slug requested and not found
    if (!record && (cleanSlug === 'attar-flexiplan' || cleanSlug === 'attar' || cleanSlug === 'default')) {
      record = await db.bundleConfig.create({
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
    }

    if (!record) {
      return NextResponse.json({ error: 'Bundle campaign not found' }, { status: 404 })
    }

    const parsedConfig = {
      ...record,
      variants: typeof record.variants === 'string' ? JSON.parse(record.variants) : record.variants,
      tiers: typeof record.tiers === 'string' ? JSON.parse(record.tiers) : record.tiers,
      productIds: record.productIds ? (typeof record.productIds === 'string' ? JSON.parse(record.productIds) : record.productIds) : [],
    }

    // Query eligible products
    let products: any[] = []

    if (parsedConfig.productSelectionMode === 'MANUAL' && parsedConfig.productIds.length > 0) {
      products = await db.product.findMany({
        where: {
          id: { in: parsedConfig.productIds },
          status: 'ACTIVE',
        },
        include: { category: true },
        orderBy: { name: 'asc' },
      })
    } else if (parsedConfig.categorySlug) {
      // Find category by slug or name
      const category = await db.category.findFirst({
        where: {
          OR: [
            { slug: parsedConfig.categorySlug },
            { name: { contains: parsedConfig.categorySlug, mode: 'insensitive' } },
          ],
        },
      })

      if (category) {
        products = await db.product.findMany({
          where: {
            categoryId: category.id,
            status: 'ACTIVE',
          },
          include: { category: true },
          orderBy: { name: 'asc' },
        })
      }
    }

    // Fallback: If no products found for category, find products with keywords or any active products
    if (products.length === 0) {
      products = await db.product.findMany({
        where: {
          status: 'ACTIVE',
          OR: [
            { name: { contains: 'oil', mode: 'insensitive' } },
            { name: { contains: 'perfume', mode: 'insensitive' } },
            { name: { contains: 'attar', mode: 'insensitive' } },
            { name: { contains: 'fragrance', mode: 'insensitive' } },
          ],
        },
        include: { category: true },
        take: 12,
      })

      // If still 0, grab the first 12 active products as demo flavors
      if (products.length === 0) {
        products = await db.product.findMany({
          where: { status: 'ACTIVE' },
          include: { category: true },
          take: 12,
        })
      }
    }

    const formattedProducts = products.map((p) => {
      let images: string[] = []
      try {
        images = typeof p.images === 'string' ? JSON.parse(p.images) : p.images
      } catch {
        images = []
      }
      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        price: p.price,
        comparePrice: p.comparePrice,
        images,
        stock: p.stock,
        brand: p.brand,
        description: p.description,
        category: p.category ? { id: p.category.id, name: p.category.name, slug: p.category.slug } : null,
      }
    })

    return NextResponse.json({
      ok: true,
      config: parsedConfig,
      products: formattedProducts,
    })
  } catch (err: any) {
    console.error('Error fetching bundle by slug:', err)
    return NextResponse.json({ error: 'Failed to load bundle builder' }, { status: 500 })
  }
}

