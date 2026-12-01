import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

// GET /api/questions?productId=xxx
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const productId = searchParams.get('productId')

    if (!productId) {
      return NextResponse.json({ error: 'productId is required' }, { status: 400 })
    }

    const questions = await db.productQuestion.findMany({
      where: { productId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            avatar: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    // Mask name for privacy (e.g. "Rahim Mia" -> "Rahim M***")
    const formatted = questions.map((q) => {
      const parts = q.user?.name?.trim().split(/\s+/) || ['Shopper']
      const masked =
        parts.length > 1
          ? `${parts[0]} ${parts[parts.length - 1].charAt(0)}***`
          : `${parts[0].slice(0, 3)}***`

      return {
        id: q.id,
        productId: q.productId,
        question: q.question,
        answer: q.answer,
        answeredAt: q.answeredAt,
        answeredBy: q.answeredBy,
        createdAt: q.createdAt,
        user: {
          id: q.user?.id,
          name: masked,
          avatar: q.user?.avatar,
        },
      }
    })

    return NextResponse.json({ ok: true, questions: formatted })
  } catch (error) {
    console.error('Fetch questions error:', error)
    return NextResponse.json({ error: 'Failed to fetch questions' }, { status: 500 })
  }
}

// POST /api/questions - Ask a new question
export async function POST(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: 'Please sign in to ask a question' }, { status: 401 })
    }

    const body = await req.json()
    const { productId, question } = body

    if (!productId || typeof productId !== 'string') {
      return NextResponse.json({ error: 'productId is required' }, { status: 400 })
    }

    if (!question || typeof question !== 'string' || question.trim().length < 3) {
      return NextResponse.json({ error: 'Question must be at least 3 characters long' }, { status: 400 })
    }

    // Verify product exists
    const product = await db.product.findUnique({
      where: { id: productId },
      select: { id: true, name: true },
    })

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    }

    const newQuestion = await db.productQuestion.create({
      data: {
        productId,
        userId: session.userId,
        question: question.trim(),
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            avatar: true,
          },
        },
      },
    })

    return NextResponse.json({
      ok: true,
      message: 'Your question has been posted. The seller will answer soon!',
      question: {
        ...newQuestion,
        user: {
          id: newQuestion.user.id,
          name: newQuestion.user.name,
          avatar: newQuestion.user.avatar,
        },
      },
    })
  } catch (error) {
    console.error('Submit question error:', error)
    return NextResponse.json({ error: 'Failed to submit question' }, { status: 500 })
  }
}

// PATCH /api/questions - Answer a question (Retailer/Owner, Order Manager, or Admin)
export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const { questionId, answer } = body

    if (!questionId || typeof questionId !== 'string') {
      return NextResponse.json({ error: 'questionId is required' }, { status: 400 })
    }

    if (!answer || typeof answer !== 'string' || answer.trim().length < 2) {
      return NextResponse.json({ error: 'Answer cannot be empty' }, { status: 400 })
    }

    const target = await db.productQuestion.findUnique({
      where: { id: questionId },
      include: {
        product: {
          select: {
            retailerId: true,
            retailer: {
              select: { storeName: true, name: true },
            },
          },
        },
      },
    })

    if (!target) {
      return NextResponse.json({ error: 'Question not found' }, { status: 404 })
    }

    // Permission check: Admin, Order Manager, or the product's Retailer
    const isOwner = target.product.retailerId === session.userId
    const isAdmin = session.role === 'ADMIN'
    const isOrderManager = session.role === 'ORDER_MANAGER'

    if (!isOwner && !isAdmin && !isOrderManager) {
      return NextResponse.json({ error: 'Only the seller or store managers can answer this question' }, { status: 403 })
    }

    const responderLabel = isAdmin
      ? 'Official Admin'
      : isOrderManager
      ? 'Customer Support'
      : target.product.retailer?.storeName || 'Seller'

    const updated = await db.productQuestion.update({
      where: { id: questionId },
      data: {
        answer: answer.trim(),
        answeredAt: new Date(),
        answeredBy: responderLabel,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            avatar: true,
          },
        },
      },
    })

    return NextResponse.json({
      ok: true,
      message: 'Answer submitted successfully',
      question: updated,
    })
  } catch (error) {
    console.error('Answer question error:', error)
    return NextResponse.json({ error: 'Failed to answer question' }, { status: 500 })
  }
}

