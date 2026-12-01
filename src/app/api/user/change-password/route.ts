import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession, verifyPassword, hashPassword } from '@/lib/auth'

// POST /api/user/change-password
export async function POST(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const { currentPassword, newPassword, confirmPassword } = body

    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
      return NextResponse.json(
        { error: 'New password must be at least 6 characters long' },
        { status: 400 }
      )
    }

    if (confirmPassword && newPassword !== confirmPassword) {
      return NextResponse.json(
        { error: 'New password and confirmation do not match' },
        { status: 400 }
      )
    }

    const user = await db.user.findUnique({
      where: { id: session.userId },
      select: { id: true, password: true },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Verify current password if user has an existing password
    if (user.password) {
      if (!currentPassword) {
        return NextResponse.json({ error: 'Current password is required' }, { status: 400 })
      }
      const isValid = await verifyPassword(currentPassword, user.password)
      if (!isValid) {
        return NextResponse.json({ error: 'Incorrect current password' }, { status: 400 })
      }
    }

    // Hash and update the new password
    const hashed = await hashPassword(newPassword)
    await db.user.update({
      where: { id: session.userId },
      data: { password: hashed },
    })

    return NextResponse.json({
      ok: true,
      message: 'Password changed successfully',
    })
  } catch (error) {
    console.error('Change password error:', error)
    return NextResponse.json({ error: 'Failed to change password' }, { status: 500 })
  }
}

