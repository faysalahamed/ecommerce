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

// GET /api/brands/[id]
export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params
    const brand = await db.brand.findUnique({ where: { id } })
    if (!brand) return NextResponse.json({ error: 'Brand not found' }, { status: 404 })

    const productCount = await db.product.count({ where: { brand: brand.name } })
    return NextResponse.json({ ok: true, brand: { ...brand, productCount } })
  } catch (error) {
    console.error('Fetch brand error:', error)
    return NextResponse.json({ error: 'Failed to fetch brand' }, { status: 500 })
  }
}

// PUT /api/brands/[id]
export async function PUT(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params
    const session = await getSession()
    if (!session || !['ADMIN', 'ORDER_MANAGER', 'RETAILER'].includes(session.role)) {
      return NextResponse.json({ error: 'Unauthorized to edit brands' }, { status: 403 })
    }

    const brand = await db.brand.findUnique({ where: { id } })
    if (!brand) return NextResponse.json({ error: 'Brand not found' }, { status: 404 })

    const body = await req.json()
    const { name, logo, description, website, isFeatured, status } = body

    const updateData: any = {}
    if (name !== undefined && name.trim()) {
      const trimmedName = name.trim()
      if (trimmedName !== brand.name) {
        // Check duplicate name
        const duplicate = await db.brand.findFirst({
          where: {
            name: { equals: trimmedName, mode: 'insensitive' },
            id: { not: id },
          },
        })
        if (duplicate) {
          return NextResponse.json({ error: `Brand "${trimmedName}" already exists` }, { status: 409 })
        }
        updateData.name = trimmedName
        updateData.slug = slugify(trimmedName)

        // Optionally cascade update to product.brand string so existing products stay synced
        try {
          await db.product.updateMany({
            where: { brand: brand.name },
            data: { brand: trimmedName },
          })
        } catch {
          // ignore cascade failure
        }
      }
    }

    if (logo !== undefined) updateData.logo = logo?.trim() || null
    if (description !== undefined) updateData.description = description?.trim() || null
    if (website !== undefined) updateData.website = website?.trim() || null
    if (isFeatured !== undefined) updateData.isFeatured = Boolean(isFeatured)
    if (status !== undefined) updateData.status = status

    const updated = await db.brand.update({
      where: { id },
      data: updateData,
    })

    return NextResponse.json({ ok: true, brand: updated })
  } catch (error: any) {
    console.error('Update brand error:', error)
    return NextResponse.json({ error: error.message || 'Failed to update brand' }, { status: 500 })
  }
}

// DELETE /api/brands/[id]
export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params
    const session = await getSession()
    if (!session || !['ADMIN', 'ORDER_MANAGER'].includes(session.role)) {
      return NextResponse.json({ error: 'Unauthorized to delete brands' }, { status: 403 })
    }

    const brand = await db.brand.findUnique({ where: { id } })
    if (!brand) return NextResponse.json({ error: 'Brand not found' }, { status: 404 })

    await db.brand.delete({ where: { id } })
    return NextResponse.json({ ok: true, message: `Brand "${brand.name}" deleted` })
  } catch (error: any) {
    console.error('Delete brand error:', error)
    return NextResponse.json({ error: error.message || 'Failed to delete brand' }, { status: 500 })
  }
}
