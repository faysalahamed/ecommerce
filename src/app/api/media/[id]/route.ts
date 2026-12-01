import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { unlink } from 'fs/promises'
import path from 'path'

// DELETE /api/media/[id]
export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params
    const session = await getSession()
    if (!session || !['ADMIN', 'ORDER_MANAGER', 'RETAILER'].includes(session.role)) {
      return NextResponse.json({ error: 'Unauthorized to delete media' }, { status: 403 })
    }

    const item = await db.media.findUnique({ where: { id } })
    if (!item) return NextResponse.json({ error: 'Media not found' }, { status: 404 })

    // Try deleting physical file from disk
    if (item.url.startsWith('/uploads/')) {
      const filename = item.url.replace('/uploads/', '')
      const filePath = path.join(process.cwd(), 'public', 'uploads', filename)
      try {
        await unlink(filePath)
      } catch {
        // ignore disk removal error if already removed
      }
    }

    await db.media.delete({ where: { id } })
    return NextResponse.json({ ok: true, message: 'Media deleted successfully' })
  } catch (error: any) {
    console.error('Delete media error:', error)
    return NextResponse.json({ error: error.message || 'Failed to delete media' }, { status: 500 })
  }
}
