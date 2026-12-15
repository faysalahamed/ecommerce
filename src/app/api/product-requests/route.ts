import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { checkServerRight } from '@/lib/rbac'

const CreateProductRequestSchema = z.object({
  productName: z.string().trim().min(2, 'Product name is required (at least 2 characters)').max(200),
  brand: z.string().trim().max(100).optional().nullable(),
  category: z.string().trim().max(100).optional().nullable(),
  quantity: z.coerce.number().int().min(1).max(10000).default(1),
  budgetPrice: z.coerce.number().min(0).optional().nullable(),
  referenceUrl: z.string().trim().max(500).optional().nullable(),
  details: z.string().trim().min(5, 'Please provide product details or specifications').max(3000),
  customerName: z.string().trim().min(2, 'Your name is required').max(120),
  customerPhone: z.string().trim().min(6, 'Valid phone number is required').max(30),
  customerEmail: z.string().trim().max(150).optional().nullable(),
  images: z.array(z.string().trim().min(1)).max(5).default([]),
})

const UpdateProductRequestSchema = z.object({
  id: z.string().min(1, 'Request ID is required'),
  status: z.enum(['PENDING', 'CONFIRMED', 'SOURCING', 'FULFILLED', 'REJECTED']).optional(),
  adminNote: z.string().trim().max(2000).optional().nullable(),
})

function parseImages(raw: string | null | undefined): string[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

async function isRequestManager(session: { userId: string; role: string }) {
  if (session.role === 'ADMIN') return true
  const check = await checkServerRight(session.userId, 'product_request.manage')
  return check.allowed
}

// GET /api/product-requests — List all (for Admin/Managers) or own requests (for Customers)
export async function GET(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: 'Please login first' }, { status: 401 })
    }

    const canManage = await isRequestManager(session)
    const statusFilter = req.nextUrl.searchParams.get('status')

    const where: Record<string, unknown> = {}
    if (!canManage) {
      where.userId = session.userId
    }
    if (statusFilter && statusFilter !== 'ALL') {
      where.status = statusFilter
    }

    const rows = await db.productRequest.findMany({
      where,
      include: {
        user: {
          select: { id: true, name: true, phone: true, email: true, role: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    const requests = rows.map((r) => ({
      ...r,
      images: parseImages(r.images),
    }))

    return NextResponse.json({
      ok: true,
      canManage,
      requests,
    })
  } catch (error) {
    console.error('GET /api/product-requests error:', error)
    return NextResponse.json({ error: 'Failed to load product requests' }, { status: 500 })
  }
}

// POST /api/product-requests — Submit a new product request (Authenticated customer/user)
export async function POST(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: 'Please login to submit a product request' }, { status: 401 })
    }

    const body = await req.json().catch(() => ({}))
    const parsed = CreateProductRequestSchema.safeParse(body)
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || 'Invalid request data'
      return NextResponse.json({ error: firstIssue }, { status: 400 })
    }

    const data = parsed.data
    const created = await db.productRequest.create({
      data: {
        userId: session.userId,
        customerName: data.customerName,
        customerPhone: data.customerPhone,
        customerEmail: data.customerEmail || null,
        productName: data.productName,
        brand: data.brand || null,
        category: data.category || null,
        quantity: data.quantity,
        budgetPrice: data.budgetPrice ?? null,
        referenceUrl: data.referenceUrl || null,
        details: data.details,
        images: JSON.stringify(data.images || []),
        status: 'PENDING',
      },
    })

    return NextResponse.json(
      {
        ok: true,
        request: {
          ...created,
          images: parseImages(created.images),
        },
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('POST /api/product-requests error:', error)
    return NextResponse.json({ error: 'Failed to submit product request' }, { status: 500 })
  }
}

// PUT /api/product-requests — Admin/Manager confirms purchase request or updates status
export async function PUT(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: 'Please login first' }, { status: 401 })
    }

    const canManage = await isRequestManager(session)
    if (!canManage) {
      return NextResponse.json({ error: 'Unauthorized: Only admin/managers can confirm product requests' }, { status: 403 })
    }

    const body = await req.json().catch(() => ({}))
    const parsed = UpdateProductRequestSchema.safeParse(body)
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || 'Invalid update payload'
      return NextResponse.json({ error: firstIssue }, { status: 400 })
    }

    const { id, status, adminNote } = parsed.data
    const existing = await db.productRequest.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Product request not found' }, { status: 404 })
    }

    const updateData: Record<string, unknown> = {}
    if (adminNote !== undefined) {
      updateData.adminNote = adminNote || null
    }

    if (status && status !== existing.status) {
      const allowedTransitions: Record<string, string[]> = {
        PENDING: ['CONFIRMED', 'REJECTED'],
        CONFIRMED: ['SOURCING', 'FULFILLED', 'REJECTED'],
        SOURCING: ['FULFILLED', 'REJECTED'],
        FULFILLED: [],
        REJECTED: [],
      }

      if (status === 'CONFIRMED' && existing.status === 'CONFIRMED') {
        return NextResponse.json({ error: 'Purchase request is already confirmed.' }, { status: 400 })
      }

      const allowed = allowedTransitions[existing.status] ?? []
      if (!allowed.includes(status)) {
        return NextResponse.json(
          { error: `Cannot change status from ${existing.status} to ${status}.` },
          { status: 400 }
        )
      }

      updateData.status = status
      if (status === 'CONFIRMED') {
        updateData.confirmedBy = session.name
        updateData.confirmedAt = new Date()
      }
    } else if (status === 'CONFIRMED' && existing.status === 'CONFIRMED') {
      return NextResponse.json({ error: 'Purchase request is already confirmed.' }, { status: 400 })
    }

    const updated = await db.productRequest.update({
      where: { id },
      data: updateData,
      include: {
        user: {
          select: { id: true, name: true, phone: true, email: true, role: true },
        },
      },
    })

    return NextResponse.json({
      ok: true,
      request: {
        ...updated,
        images: parseImages(updated.images),
      },
    })
  } catch (error) {
    console.error('PUT /api/product-requests error:', error)
    return NextResponse.json({ error: 'Failed to update product request' }, { status: 500 })
  }
}

// DELETE /api/product-requests?id=...
export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: 'Please login first' }, { status: 401 })
    }

    const id = req.nextUrl.searchParams.get('id')
    if (!id) {
      return NextResponse.json({ error: 'Request ID is required' }, { status: 400 })
    }

    const existing = await db.productRequest.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Product request not found' }, { status: 404 })
    }

    const canManage = await isRequestManager(session)
    const isOwnerPending = existing.userId === session.userId && existing.status === 'PENDING'

    if (!canManage && !isOwnerPending) {
      return NextResponse.json(
        { error: 'Only pending requests can be cancelled by the customer' },
        { status: 403 }
      )
    }

    await db.productRequest.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('DELETE /api/product-requests error:', error)
    return NextResponse.json({ error: 'Failed to delete product request' }, { status: 500 })
  }
}
