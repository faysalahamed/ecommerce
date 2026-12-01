import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { DEFAULT_ATTAR_CONFIG } from '@/lib/bundle-defaults'

// Public API: Get all active bundle builder campaigns
export async function GET() {
  try {
    let records = await db.bundleConfig.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
    })

    // If empty, auto-seed default Attar config so customers have something to build immediately
    if (records.length === 0) {
      const created = await db.bundleConfig.create({
        data: {
          slug: DEFAULT_ATTAR_CONFIG.slug,
          title: DEFAULT_ATTAR_CONFIG.title,
          subtitle: DEFAULT_ATTAR_CONFIG.subtitle,
          bannerImage: DEFAULT_ATTAR_CONFIG.bannerImage,
          isActive: DEFAULT_ATTAR_CONFIG.isActive,
          unitName: DEFAULT_ATTAR_CONFIG.unitName,
          unitSingular: DEFAULT_ATTAR_CONFIG.unitSingular,
          unitPlural: DEFAULT_ATTAR_CONFIG.unitPlural,
          variants: JSON.stringify(DEFAULT_ATTAR_CONFIG.variants),
          minItems: DEFAULT_ATTAR_CONFIG.minItems,
          maxItems: DEFAULT_ATTAR_CONFIG.maxItems,
          minOrderAmount: DEFAULT_ATTAR_CONFIG.minOrderAmount || 0,
          tiers: JSON.stringify(DEFAULT_ATTAR_CONFIG.tiers),
          productSelectionMode: DEFAULT_ATTAR_CONFIG.productSelectionMode,
          categorySlug: DEFAULT_ATTAR_CONFIG.categorySlug,
        },
      })
      records = [created]
    }

    const configs = records.map((r) => ({
      id: r.id,
      slug: r.slug,
      title: r.title,
      subtitle: r.subtitle,
      bannerImage: r.bannerImage,
      unitName: r.unitName,
      unitSingular: r.unitSingular,
      unitPlural: r.unitPlural,
      minItems: r.minItems,
      maxItems: r.maxItems,
      variants: typeof r.variants === 'string' ? JSON.parse(r.variants) : r.variants,
      tiers: typeof r.tiers === 'string' ? JSON.parse(r.tiers) : r.tiers,
    }))

    return NextResponse.json({ ok: true, configs })
  } catch (err: any) {
    console.error('Error in public bundles GET:', err)
    return NextResponse.json({ ok: false, configs: [DEFAULT_ATTAR_CONFIG] })
  }
}

