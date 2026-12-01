import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

function slugify(s: string) {
  return (
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || `brand-${Date.now().toString(36)}`
  )
}

// GET /api/brands
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const search = searchParams.get('search') || ''
    const featuredOnly = searchParams.get('featured') === 'true'
    const all = searchParams.get('all') === 'true'
    const limit = Math.min(parseInt(searchParams.get('limit') || '100', 10), 200)

    const where: any = {}
    if (featuredOnly) where.isFeatured = true
    if (search.trim()) {
      where.OR = [
        { name: { contains: search.trim(), mode: 'insensitive' } },
        { description: { contains: search.trim(), mode: 'insensitive' } },
      ]
    }

    const brands = await db.brand.findMany({
      where,
      orderBy: [{ isFeatured: 'desc' }, { name: 'asc' }],
      take: all ? undefined : limit,
    })

    // Get product count per brand
    const brandNames = brands.map((b) => b.name)
    const productCounts = await db.product.groupBy({
      by: ['brand'],
      where: {
        brand: { in: brandNames },
      },
      _count: { _all: true },
    })

    const countMap: Record<string, number> = {}
    for (const pc of productCounts) {
      if (pc.brand) {
        countMap[pc.brand] = pc._count._all
      }
    }

    const enriched = brands.map((b) => ({
      ...b,
      productCount: countMap[b.name] || 0,
    }))

    return NextResponse.json({ ok: true, brands: enriched, total: enriched.length })
  } catch (error) {
    console.error('Fetch brands error:', error)
    return NextResponse.json({ error: 'Failed to fetch brands' }, { status: 500 })
  }
}

// POST /api/brands — Create a brand
export async function POST(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session || !['ADMIN', 'ORDER_MANAGER', 'RETAILER'].includes(session.role)) {
      return NextResponse.json({ error: 'Unauthorized to create brands' }, { status: 403 })
    }

    const body = await req.json()
    const { name, logo, description, website, isFeatured = false, status = 'ACTIVE' } = body

    if (!name || typeof name !== 'string' || !name.trim()) {
      return NextResponse.json({ error: 'Brand name is required' }, { status: 400 })
    }

    const trimmedName = name.trim()
    const slug = slugify(trimmedName)

    // Check if brand exists
    const existing = await db.brand.findFirst({
      where: {
        OR: [{ name: { equals: trimmedName, mode: 'insensitive' } }, { slug }],
      },
    })
    if (existing) {
      return NextResponse.json({ error: `Brand with name "${trimmedName}" already exists` }, { status: 409 })
    }

    const brand = await db.brand.create({
      data: {
        name: trimmedName,
        slug,
        logo: logo?.trim() || null,
        description: description?.trim() || null,
        website: website?.trim() || null,
        isFeatured: Boolean(isFeatured),
        status: status || 'ACTIVE',
      },
    })

    return NextResponse.json({ ok: true, brand }, { status: 201 })
  } catch (error: any) {
    console.error('Create brand error:', error)
    return NextResponse.json({ error: error.message || 'Failed to create brand' }, { status: 500 })
  }
}
