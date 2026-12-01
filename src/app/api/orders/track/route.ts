import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/orders/track?query=DZ12345678 or phone
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const query = searchParams.get('query')?.trim() || searchParams.get('orderNumber')?.trim() || searchParams.get('phone')?.trim()

    if (!query) {
      return NextResponse.json(
        { error: 'Please enter an Order Number or registered phone number.' },
        { status: 400 }
      )
    }

    // Try finding by exact orderNumber first, or contains
    let order = await db.order.findFirst({
      where: {
        OR: [
          { orderNumber: { equals: query, mode: 'insensitive' } },
          { id: query },
          { user: { phone: { contains: query } } },
        ],
      },
      include: {
        items: true,
        user: { select: { name: true, phone: true } },
      },
      orderBy: { createdAt: 'desc' },
    })

    if (!order) {
      return NextResponse.json(
        { error: `No active order found matching "${query}". Please verify your Order Number (e.g. DZ12345678) or phone number.` },
        { status: 404 }
      )
    }

    // Determine current progression step (1 to 4)
    let step = 1
    if (order.status === 'CONFIRMED') step = 2
    if (order.status === 'SHIPPED') step = 3
    if (order.status === 'DELIVERED') step = 4
    if (order.status === 'CANCELLED') step = -1

    // Estimated delivery calculation (3 days after order placed)
    const placedDate = new Date(order.createdAt)
    const estDeliveryDate = new Date(placedDate.getTime() + 3 * 24 * 60 * 60 * 1000)

    // Mask phone for privacy
    const rawPhone = order.user?.phone || ''
    const maskedPhone = rawPhone.length > 6
      ? rawPhone.slice(0, 4) + '****' + rawPhone.slice(-3)
      : rawPhone

    const timeline = [
      {
        stage: 'Order Placed',
        description: 'Order successfully registered and verified.',
        time: placedDate.toLocaleString(),
        completed: step >= 1,
        active: step === 1,
      },
      {
        stage: 'Confirmed & Packed',
        description: 'Seller confirmed items; package secured and sorted at fulfillment hub.',
        time: step >= 2 ? new Date(placedDate.getTime() + 12 * 3600 * 1000).toLocaleString() : 'Pending confirmation',
        completed: step >= 2,
        active: step === 2,
      },
      {
        stage: 'Dispatched & In Transit',
        description: 'Handed over to courier express logistics. Out for regional transit.',
        time: step >= 3 ? new Date(placedDate.getTime() + 36 * 3600 * 1000).toLocaleString() : 'Pending dispatch',
        completed: step >= 3,
        active: step === 3,
      },
      {
        stage: 'Delivered',
        description: 'Delivered to recipient address and payment verified.',
        time: step >= 4 ? new Date(placedDate.getTime() + 60 * 3600 * 1000).toLocaleString() : `Estimated by ${estDeliveryDate.toLocaleDateString()}`,
        completed: step >= 4,
        active: step === 4,
      },
    ]

    return NextResponse.json({
      order: {
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        step,
        paymentStatus: order.paymentStatus,
        paymentMethod: order.paymentMethod,
        subtotal: order.subtotal,
        shipping: order.shipping,
        total: order.total,
        address: order.address,
        recipient: {
          name: order.user?.name || 'Customer',
          phone: maskedPhone,
        },
        courier: 'ShopZilla Express Logistics Nationwide',
        createdAt: order.createdAt,
        estimatedDelivery: estDeliveryDate.toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }),
        timeline,
        items: order.items.map((it) => ({
          id: it.id,
          name: it.name,
          price: it.price,
          quantity: it.quantity,
          image: it.image,
        })),
      },
    })
  } catch (e) {
    console.error('Order tracking error:', e)
    return NextResponse.json(
      { error: 'Failed to retrieve order tracking information.' },
      { status: 500 }
    )
  }
}

