import { db } from '@/lib/db'

export interface SellerMetrics {
  positiveSellerPct: number | null
  shipOnTimePct: number | null
  chatResponsePct: number | null
  totalReviews: number
  totalOrders: number
  totalQuestions: number
}

/**
 * Calculates real, database-driven seller performance metrics for a retailer:
 * - Positive Seller (%): Percentage of reviews with rating >= 4 across all seller products
 * - Ship on Time (%): Percentage of non-cancelled order items across all seller products
 * - Chat / Q&A Response (%): Percentage of customer questions answered by the seller
 */
export async function calculateSellerMetrics(retailerId: string): Promise<SellerMetrics> {
  if (!retailerId) {
    return {
      positiveSellerPct: null,
      shipOnTimePct: null,
      chatResponsePct: null,
      totalReviews: 0,
      totalOrders: 0,
      totalQuestions: 0,
    }
  }

  const [reviews, orderItems, questions] = await Promise.all([
    db.review.findMany({
      where: { product: { retailerId } },
      select: { rating: true },
    }),
    db.orderItem.findMany({
      where: { product: { retailerId } },
      select: { order: { select: { status: true } } },
    }),
    db.productQuestion.findMany({
      where: { product: { retailerId } },
      select: { answer: true },
    }),
  ])

  const totalReviews = reviews.length
  const positiveReviews = reviews.filter((r) => r.rating >= 4).length
  const positiveSellerPct = totalReviews > 0 ? Math.round((positiveReviews / totalReviews) * 100) : null

  const totalOrders = orderItems.length
  const fulfilledOrActive = orderItems.filter((oi) => oi.order.status !== 'CANCELLED').length
  const shipOnTimePct = totalOrders > 0 ? Math.round((fulfilledOrActive / totalOrders) * 100) : null

  const totalQuestions = questions.length
  const answeredQuestions = questions.filter((q) => Boolean(q.answer && q.answer.trim())).length
  const chatResponsePct = totalQuestions > 0 ? Math.round((answeredQuestions / totalQuestions) * 100) : null

  return {
    positiveSellerPct,
    shipOnTimePct,
    chatResponsePct,
    totalReviews,
    totalOrders,
    totalQuestions,
  }
}
