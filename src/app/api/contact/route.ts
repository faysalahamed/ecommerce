import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

// POST /api/contact — Public inquiry submission
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { name, email, phone, subject, message } = body

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 })
    }
    if (!message || !message.trim()) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 })
    }
    if (!email && !phone) {
      return NextResponse.json({ error: 'Please provide either an email or a phone number' }, { status: 400 })
    }

    const newMessage = await db.contactMessage.create({
      data: {
        id: `msg_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 8)}`,
        name: name.trim(),
        email: email ? email.trim() : null,
        phone: phone ? phone.trim() : null,
        subject: subject ? subject.trim() : 'General Inquiry',
        message: message.trim(),
        status: 'UNREAD',
      },
    })

    return NextResponse.json({
      success: true,
      message: 'Your message has been sent successfully! Our customer team will reach out soon.',
      id: newMessage.id,
    })
  } catch (error: any) {
    console.error('Contact submission error:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}

// GET /api/contact — Admin inquiry list
export async function GET(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    const messages = await db.contactMessage.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    })

    return NextResponse.json({ success: true, messages })
  } catch (error: any) {
    console.error('Get contact messages error:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}

// PATCH /api/contact — Update message status (e.g. mark as READ/RESOLVED)
export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    const { id, status } = await req.json()
    if (!id || !status) {
      return NextResponse.json({ error: 'id and status are required' }, { status: 400 })
    }

    await db.contactMessage.update({
      where: { id },
      data: { status },
    })

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Update contact message error:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}

