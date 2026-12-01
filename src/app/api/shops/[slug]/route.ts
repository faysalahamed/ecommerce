import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { calculateSellerMetrics } from '@/lib/seller-metrics'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params
    if (!slug) {
      return NextResponse.json({ error: 'Shop slug required' }, { status: 400 })
    }

    const cleanSlug = decodeURIComponent(slug).trim().toLowerCase()

    // 1. Find retailer by shopSlug, storeName, or id
    const retailer = await db.user.findFirst({
      where: {
        OR: [
          { shopSlug: { equals: cleanSlug, mode: 'insensitive' } },
          { storeName: { equals: cleanSlug, mode: 'insensitive' } },
          { id: slug },
        ],
      },
      select: {
        id: true,
        name: true,
        storeName: true,
        shopSlug: true,
        shopBanner: true,
        shopBio: true,
        avatar: true,
        phone: true,
        createdAt: true,
      },
    })

    if (!retailer) {
      return NextResponse.json({ error: 'Shop not found' }, { status: 404 })
    }

    // 2. Fetch products & real seller metrics in parallel
    const [products, sellerMetrics] = await Promise.all([
      db.product.findMany({
        where: {
          retailerId: retailer.id,
        },
        include: {
          category: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      calculateSellerMetrics(retailer.id),
    ])

    // Parse images
    const formattedProducts = products.map((p) => {
      let imagesList: string[] = []
      try {
        const parsed = JSON.parse(p.images)
        imagesList = Array.isArray(parsed) ? parsed : [p.images]
      } catch {
        imagesList = p.images ? [p.images] : []
      }
      return {
        ...p,
        images: imagesList,
        retailer: {
          id: retailer.id,
          name: retailer.name,
          storeName: retailer.storeName,
          shopSlug: retailer.shopSlug,
          shopBanner: retailer.shopBanner,
          shopBio: retailer.shopBio,
          avatar: retailer.avatar,
        },
      }
    })

    return NextResponse.json({
      ok: true,
      shop: {
        id: retailer.id,
        name: retailer.name,
        storeName: retailer.storeName || retailer.name,
        shopSlug: retailer.shopSlug,
        shopBanner: retailer.shopBanner,
        shopBio: retailer.shopBio,
        avatar: retailer.avatar,
        phone: retailer.phone,
        memberSince: retailer.createdAt,
        totalProducts: products.length,
        sellerMetrics,
      },
      products: formattedProducts,
    })
  } catch (error) {
    console.error('Shop fetch error:', error)
    return NextResponse.json({ error: 'Failed to fetch shop' }, { status: 500 })
  }
}

