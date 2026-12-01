import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'

// GET /api/media — List media files with search & pagination
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const search = searchParams.get('search') || ''
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10))
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '60', 10)))
    const skip = (page - 1) * limit

    const where: any = {}
    if (search.trim()) {
      where.OR = [
        { name: { contains: search.trim(), mode: 'insensitive' } },
        { url: { contains: search.trim(), mode: 'insensitive' } },
      ]
    }

    const [total, media, sizeAgg] = await Promise.all([
      db.media.count({ where }),
      db.media.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      db.media.aggregate({
        _sum: { size: true },
      }),
    ])

    return NextResponse.json({
      ok: true,
      media,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
      totalStorageBytes: sizeAgg._sum.size || 0,
    })
  } catch (error) {
    console.error('Fetch media error:', error)
    return NextResponse.json({ error: 'Failed to fetch media library' }, { status: 500 })
  }
}

// POST /api/media — Upload 1 or multiple media files
export async function POST(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const formData = await req.formData()
    const files = formData.getAll('files') as File[]

    if (!files || files.length === 0) {
      return NextResponse.json({ error: 'No files provided' }, { status: 400 })
    }

    const uploadDir = path.join(process.cwd(), 'public', 'uploads')
    await mkdir(uploadDir, { recursive: true })

    const createdMedia: any[] = []

    for (const file of files) {
      // Validate file type
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']
      if (!validTypes.includes(file.type)) {
        return NextResponse.json(
          { error: `Invalid file type: ${file.type}. Supported formats: JPG, PNG, WebP, GIF, SVG` },
          { status: 400 }
        )
      }

      // Max 10MB per file
      if (file.size > 10 * 1024 * 1024) {
        return NextResponse.json(
          { error: `File "${file.name}" exceeds 10MB limit` },
          { status: 400 }
        )
      }

      const ext = file.name.split('.').pop() || 'jpg'
      const cleanOriginalName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
      const uniqueFilename = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${ext}`
      const filePath = path.join(uploadDir, uniqueFilename)

      const bytes = await file.arrayBuffer()
      const buffer = Buffer.from(bytes)
      await writeFile(filePath, buffer)

      const url = `/uploads/${uniqueFilename}`

      const mediaRecord = await db.media.create({
        data: {
          name: cleanOriginalName,
          url,
          size: file.size,
          mimeType: file.type,
          folder: 'uploads',
        },
      })

      createdMedia.push(mediaRecord)
    }

    return NextResponse.json({
      ok: true,
      media: createdMedia,
      urls: createdMedia.map((m) => m.url),
    }, { status: 201 })
  } catch (error: any) {
    console.error('Media upload error:', error)
    return NextResponse.json({ error: error.message || 'Media upload failed' }, { status: 500 })
  }
}
