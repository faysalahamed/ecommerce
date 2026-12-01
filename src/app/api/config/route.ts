import { NextRequest, NextResponse } from 'next/server'
import { isOtpEnabled } from '@/lib/config'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { HERO_SLIDES } from '@/lib/brand'
import {
  DEFAULT_DELIVERY_CONFIG,
  DEFAULT_DELIVERY_LOCATIONS,
  DEFAULT_DELIVERY_HUBS,
  type DeliveryConfig,
  type DeliveryLocation,
  type DeliveryHub,
} from '@/lib/delivery'
import {
  DEFAULT_TOPBAR_CONFIG,
  type TopbarConfig,
} from '@/lib/topbar'
import {
  DEFAULT_HERO_SIDE_BANNERS,
  DEFAULT_AD_BANNERS,
  DEFAULT_CUSTOMER_CARE_CONFIG,
  DEFAULT_ABOUT_US_CONFIG,
  DEFAULT_CONTACT_US_CONFIG,
  type HeroSideBanner,
  type AdBannersConfig,
  type CustomerCareConfig,
  type AboutUsConfig,
  type ContactUsConfig,
} from '@/lib/promo-config'
import {
  DEFAULT_ROLE_PERMISSIONS,
  type RolePermissionsMap,
} from '@/lib/permissions'

// GET /api/config
// Returns public site configuration flags, banners, delivery settings, locations, hubs, hero slider slides, and parameterized flash sale config
export async function GET() {
  let promoBanner: { title: string; tag?: string } | null = null
  let deliveryConfig: DeliveryConfig = { ...DEFAULT_DELIVERY_CONFIG }
  let deliveryLocations: DeliveryLocation[] = [...DEFAULT_DELIVERY_LOCATIONS]
  let deliveryHubs: DeliveryHub[] = [...DEFAULT_DELIVERY_HUBS]
  let heroSlides: any = null
  let flashSaleConfig: {
    enabled: boolean
    title: string
    startTime: string
    endTime: string
    discountNote?: string
  } | null = {
    enabled: true,
    title: 'Flash Sale',
    startTime: new Date(Date.now() - 3600 * 1000).toISOString(),
    endTime: new Date(Date.now() + 86400 * 1000 * 7).toISOString(),
    discountNote: 'On Sale Now',
  }
  let topbarConfig: TopbarConfig | null = null
  let heroSideBanners: HeroSideBanner[] | null = null
  let adBanners: AdBannersConfig | null = null
  let customerCareConfig: CustomerCareConfig | null = null
  let aboutUsConfig: AboutUsConfig | null = null
  let contactUsConfig: ContactUsConfig | null = null
  let rolePermissions: RolePermissionsMap = { ...DEFAULT_ROLE_PERMISSIONS }

  try {
    const rows: any = await db.$queryRawUnsafe(
      `SELECT key, value FROM "SiteConfig" WHERE key IN ('promo_banner', 'delivery_config', 'delivery_locations', 'delivery_hubs', 'hero_slides', 'flash_sale_config', 'topbar_config', 'hero_side_banners', 'ad_banners', 'customer_care_config', 'about_us_config', 'contact_us_config', 'role_menu_permissions')`
    )
    if (rows && rows.length > 0) {
      for (const row of rows) {
        if (row.key === 'promo_banner' && row.value) {
          try {
            const parsed = JSON.parse(row.value)
            if (parsed && parsed.enabled) {
              promoBanner = {
                title: parsed.title,
                tag: parsed.tag || 'LIMITED TIME OFFER',
              }
            }
          } catch {
            promoBanner = { title: row.value, tag: 'LIMITED TIME OFFER' }
          }
        }
        if (row.key === 'delivery_config' && row.value) {
          try {
            const parsed = JSON.parse(row.value)
            deliveryConfig = { ...DEFAULT_DELIVERY_CONFIG, ...parsed }
          } catch {
            // fallback
          }
        }
        if (row.key === 'delivery_locations' && row.value) {
          try {
            const parsed = JSON.parse(row.value)
            if (Array.isArray(parsed) && parsed.length > 0) {
              deliveryLocations = parsed
            }
          } catch {
            // fallback
          }
        }
        if (row.key === 'delivery_hubs' && row.value) {
          try {
            const parsed = JSON.parse(row.value)
            if (Array.isArray(parsed) && parsed.length > 0) {
              deliveryHubs = parsed
            }
          } catch {
            // fallback
          }
        }
        if (row.key === 'hero_slides' && row.value) {
          try {
            const parsed = JSON.parse(row.value)
            if (Array.isArray(parsed) && parsed.length > 0) {
              heroSlides = parsed
            }
          } catch {
            // fallback
          }
        }
        if (row.key === 'flash_sale_config' && row.value) {
          try {
            const parsed = JSON.parse(row.value)
            if (parsed && typeof parsed === 'object') {
              flashSaleConfig = {
                enabled: parsed.enabled !== undefined ? Boolean(parsed.enabled) : true,
                title: parsed.title || 'Flash Sale',
                startTime: parsed.startTime || new Date(Date.now() - 3600 * 1000).toISOString(),
                endTime: parsed.endTime || new Date(Date.now() + 86400 * 1000 * 2).toISOString(),
                discountNote: parsed.discountNote || 'On Sale Now',
              }
            }
          } catch {
            // fallback
          }
        }
        if (row.key === 'topbar_config' && row.value) {
          try {
            const parsed = JSON.parse(row.value)
            if (parsed && typeof parsed === 'object') {
              topbarConfig = {
                ...DEFAULT_TOPBAR_CONFIG,
                ...parsed,
              }
            }
          } catch {
            // fallback
          }
        }
        if (row.key === 'hero_side_banners' && row.value) {
          try {
            const parsed = JSON.parse(row.value)
            if (Array.isArray(parsed) && parsed.length > 0) {
              heroSideBanners = parsed
            }
          } catch {
            // fallback
          }
        }
        if (row.key === 'ad_banners' && row.value) {
          try {
            const parsed = JSON.parse(row.value)
            if (parsed && typeof parsed === 'object') {
              adBanners = { ...DEFAULT_AD_BANNERS, ...parsed }
            }
          } catch {
            // fallback
          }
        }
        if (row.key === 'customer_care_config' && row.value) {
          try {
            const parsed = JSON.parse(row.value)
            if (parsed && typeof parsed === 'object') {
              customerCareConfig = { ...DEFAULT_CUSTOMER_CARE_CONFIG, ...parsed }
            }
          } catch {
            // fallback
          }
        }
        if (row.key === 'about_us_config' && row.value) {
          try {
            const parsed = JSON.parse(row.value)
            if (parsed && typeof parsed === 'object') {
              aboutUsConfig = { ...DEFAULT_ABOUT_US_CONFIG, ...parsed }
            }
          } catch {
            // fallback
          }
        }
        if (row.key === 'contact_us_config' && row.value) {
          try {
            const parsed = JSON.parse(row.value)
            if (parsed && typeof parsed === 'object') {
              contactUsConfig = { ...DEFAULT_CONTACT_US_CONFIG, ...parsed }
            }
          } catch {
            // fallback
          }
        }
        if (row.key === 'role_menu_permissions' && row.value) {
          try {
            const parsed = JSON.parse(row.value)
            if (parsed && typeof parsed === 'object') {
              rolePermissions = { ...DEFAULT_ROLE_PERMISSIONS, ...parsed }
            }
          } catch {
            // fallback
          }
        }
      }
    }
  } catch {
    // If SiteConfig table is empty or error
  }

  // Default fallback if not yet customized
  const defaultFlashSaleConfig = {
    enabled: true,
    title: 'Flash Sale',
    startTime: new Date(Date.now() - 3600 * 1000).toISOString(),
    endTime: new Date(Date.now() + 86400 * 1000 * 2).toISOString(),
    discountNote: 'On Sale Now',
  }

  return NextResponse.json({
    otpEnabled: isOtpEnabled(),
    promoBanner,
    deliveryConfig,
    deliveryLocations,
    deliveryHubs,
    heroSlides: heroSlides || HERO_SLIDES,
    heroSideBanners: heroSideBanners || DEFAULT_HERO_SIDE_BANNERS,
    adBanners: adBanners || DEFAULT_AD_BANNERS,
    customerCareConfig: customerCareConfig || DEFAULT_CUSTOMER_CARE_CONFIG,
    aboutUsConfig: aboutUsConfig || DEFAULT_ABOUT_US_CONFIG,
    contactUsConfig: contactUsConfig || DEFAULT_CONTACT_US_CONFIG,
    flashSaleConfig: flashSaleConfig || defaultFlashSaleConfig,
    topbarConfig: topbarConfig || DEFAULT_TOPBAR_CONFIG,
    rolePermissions,
  })
}

// PUT /api/config — Admin only update site configuration
export async function PUT(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Only admins can update site config' }, { status: 403 })
    }

    const body = await req.json()
    const { key, value } = body

    if (!key) {
      return NextResponse.json({ error: 'Key is required' }, { status: 400 })
    }

    const stringVal = typeof value === 'string' ? value : JSON.stringify(value)

    await db.$executeRawUnsafe(
      `INSERT INTO "SiteConfig" (key, value, "createdAt", "updatedAt")
       VALUES ($1, $2, NOW(), NOW())
       ON CONFLICT (key) DO UPDATE SET value = $2, "updatedAt" = NOW()`,
      key,
      stringVal
    )

    return NextResponse.json({ ok: true, key, value })
  } catch (e) {
    console.error('Config update error:', e)
    return NextResponse.json({ error: 'Failed to update configuration' }, { status: 500 })
  }
}

// DELETE /api/config?key=promo_banner — Admin only remove configuration
export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Only admins can delete site config' }, { status: 403 })
    }

    const { searchParams } = new URL(req.url)
    const key = searchParams.get('key')
    if (!key) {
      return NextResponse.json({ error: 'Key is required' }, { status: 400 })
    }

    await db.$executeRawUnsafe(`DELETE FROM "SiteConfig" WHERE key = $1`, key)
    return NextResponse.json({ ok: true, removed: key })
  } catch (e) {
    console.error('Config delete error:', e)
    return NextResponse.json({ error: 'Failed to delete configuration' }, { status: 500 })
  }
}
