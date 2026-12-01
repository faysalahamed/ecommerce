import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

export async function POST(req: NextRequest) {
  try {
    let body: any = {}
    const contentType = req.headers.get('content-type') || ''

    if (contentType.includes('application/json')) {
      body = await req.json()
    } else {
      const text = await req.text()
      if (text) {
        try {
          body = JSON.parse(text)
        } catch {
          body = {}
        }
      }
    }

    const {
      visitorId,
      eventType = 'PAGE_VIEW',
      path,
      query,
      productId,
      productName,
      storeName,
      metadata,
    } = body

    if (!visitorId) {
      return NextResponse.json({ error: 'visitorId is required' }, { status: 400 })
    }

    // Optional logged-in user check
    const session = await getSession()
    const userId = session?.userId || null

    // Client IP & User Agent
    const forwarded = req.headers.get('x-forwarded-for')
    const ip = forwarded ? forwarded.split(',')[0].trim() : req.headers.get('x-real-ip') || null
    const userAgent = req.headers.get('user-agent') || null

    // Deduplication check: Avoid recording duplicate search / view within 3 seconds
    if (eventType === 'SEARCH' && query) {
      const recent = await db.analyticsEvent.findFirst({
        where: {
          visitorId,
          eventType: 'SEARCH',
          query: query.trim(),
          createdAt: { gte: new Date(Date.now() - 3000) },
        },
      })
      if (recent) {
        return NextResponse.json({ success: true, deduplicated: true })
      }
    }

    await db.analyticsEvent.create({
      data: {
        id: `ev_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 8)}`,
        visitorId,
        userId,
        eventType,
        path: path || null,
        query: query ? query.trim() : null,
        productId: productId || null,
        productName: productName || null,
        storeName: storeName || null,
        metadata: metadata ? JSON.stringify(metadata) : null,
        ip,
        userAgent,
      },
    })

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Analytics track error:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
