import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized: Admin access required' }, { status: 403 })
    }

    // 1. Total Visitors & Breakdown
    const totalEvents = await db.analyticsEvent.count()
    
    // Unique visitors count
    const uniqueVisitorsResult = await db.analyticsEvent.groupBy({
      by: ['visitorId'],
      _count: { id: true },
    })
    const totalUniqueVisitors = uniqueVisitorsResult.length

    // Logged in vs Guest unique visitors
    const loggedInVisitorsResult = await db.analyticsEvent.groupBy({
      by: ['visitorId'],
      where: { userId: { not: null } },
    })
    const loggedInVisitorsCount = loggedInVisitorsResult.length
    const guestVisitorsCount = Math.max(0, totalUniqueVisitors - loggedInVisitorsCount)

    // 2. Total Searches & Top Search Queries
    const totalSearches = await db.analyticsEvent.count({
      where: { eventType: 'SEARCH' },
    })

    const topSearchesRaw = await db.analyticsEvent.groupBy({
      by: ['query'],
      where: {
        eventType: 'SEARCH',
        query: { not: null },
      },
      _count: { id: true },
      orderBy: {
        _count: { id: 'desc' },
      },
      take: 15,
    })

    const topSearches = topSearchesRaw
      .filter((s) => s.query && s.query.trim().length > 0)
      .map((s) => ({
        query: s.query,
        count: s._count.id,
      }))

    // 3. Total Product Views & Top Viewed Products
    const totalProductViews = await db.analyticsEvent.count({
      where: { eventType: 'PRODUCT_VIEW' },
    })

    const topProductsRaw = await db.analyticsEvent.groupBy({
      by: ['productId', 'productName'],
      where: {
        eventType: 'PRODUCT_VIEW',
        productId: { not: null },
      },
      _count: { id: true },
      orderBy: {
        _count: { id: 'desc' },
      },
      take: 15,
    })

    const topProducts = topProductsRaw
      .filter((p) => p.productId)
      .map((p) => ({
        productId: p.productId,
        productName: p.productName || 'Unknown Product',
        count: p._count.id,
      }))

    // 4. Recent Real-Time Events (Latest 40)
    const recentEvents = await db.analyticsEvent.findMany({
      orderBy: { createdAt: 'desc' },
      take: 40,
    })

    return NextResponse.json({
      success: true,
      stats: {
        totalEvents,
        totalUniqueVisitors,
        loggedInVisitorsCount,
        guestVisitorsCount,
        totalSearches,
        totalProductViews,
      },
      topSearches,
      topProducts,
      recentEvents,
    })
  } catch (error: any) {
    console.error('Analytics stats error:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}

