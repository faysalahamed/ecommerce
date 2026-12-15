'use client'

import { useEffect, useState } from 'react'
import { useStore } from '@/lib/store'
import { ProductCard, type ProductFE } from '@/components/ecommerce/product-card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Flame, Zap, TrendingUp, Clock, ChevronRight, ChevronUp, Gift, Truck, Sparkles, LayoutGrid, User } from 'lucide-react'
import { HeroSlider } from '@/components/ecommerce/hero-slider'
import { getInterestCategoryIds, getInterestBrands } from '@/lib/browsing-history'
import { motion } from 'framer-motion'
import {
  DEFAULT_HERO_SIDE_BANNERS,
  DEFAULT_AD_BANNERS,
  type HeroSideBanner,
  type AdBannersConfig,
} from '@/lib/promo-config'

const CATEGORY_ICONS: Record<string, string> = {
  laptop: '💻',
  shirt: '👕',
  sofa: '🛋️',
  smartphone: '📱',
  heart: '❤️',
  dumbbell: '🏋️',
  'shopping-cart': '🛒',
  book: '📚',
  watch: '⌚',
  gamepad: '🎮',
  baby: '🍼',
  utensils: '🍳',
  car: '🚗',
  sparkles: '💎',
  tag: '🏷️',
}

export interface FlashSaleConfig {
  enabled: boolean
  title: string
  startTime: string
  endTime: string
  discountNote?: string
}

const DEFAULT_FLASH_CONFIG: FlashSaleConfig = {
  enabled: true,
  title: 'Flash Sale',
  startTime: new Date(Date.now() - 3600 * 1000).toISOString(),
  endTime: new Date(Date.now() + 86400 * 1000 * 7).toISOString(),
  discountNote: 'On Sale Now',
}

export function HomeView({
  categories = [],
}: {
  categories?: { id: string; name: string; icon: string | null }[]
}) {
  const navigate = useStore((s) => s.navigate)
  const siteConfig = useStore((s) => s.siteConfig)
  const fetchSiteConfig = useStore((s) => s.fetchSiteConfig)
  const setCategoryDrawerOpen = useStore((s) => s.setCategoryDrawerOpen)
  const [flashSale, setFlashSale] = useState<ProductFE[]>([])
  const [featured, setFeatured] = useState<ProductFE[]>([])
  const [latest, setLatest] = useState<ProductFE[]>([])
  const [bundleConfigs, setBundleConfigs] = useState<
    Array<{
      id?: string
      slug: string
      title: string
      subtitle?: string | null
      bannerImage?: string | null
      unitPlural?: string
      variants?: Array<{ label?: string }>
      tiers?: Array<{ minItems?: number; minQty?: number; discountPercent?: number; discountPct?: number }>
    }>
  >([])
  const [isPersonalized, setIsPersonalized] = useState(false)
  const [loading, setLoading] = useState(true)
  const [visibleCount, setVisibleCount] = useState(18) // Multiples of 6 for clean 6-column rows

  // Parameterized Flash Sale configuration state
  const [flashConfig, setFlashConfig] = useState<FlashSaleConfig>(DEFAULT_FLASH_CONFIG)
  const [flashStatus, setFlashStatus] = useState<'ACTIVE' | 'UPCOMING' | 'EXPIRED' | 'DISABLED'>('ACTIVE')
  const [timerValues, setTimerValues] = useState<{ hours: number; mins: number; secs: number }>({
    hours: 0,
    mins: 0,
    secs: 0,
  })

  // Smooth scroll handler accounting for the sticky header + breathing room so titles are never hidden
  const scrollToSection = (id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    const header = document.querySelector('header')
    const headerHeight = header ? header.getBoundingClientRect().height : 120
    const extraPadding = 24 // 24px breathing space ensures section title and badges are fully visible
    const totalOffset = headerHeight + extraPadding
    const elementPosition = el.getBoundingClientRect().top
    const offsetPosition = elementPosition + window.pageYOffset - totalOffset

    window.scrollTo({
      top: Math.max(0, offsetPosition),
      behavior: 'smooth',
    })
  }

  // Ensure site config is prefetched
  useEffect(() => { fetchSiteConfig() }, [fetchSiteConfig])

  // Apply flash sale config from global cache
  useEffect(() => {
    if (siteConfig?.flashSaleConfig) {
      setFlashConfig(siteConfig.flashSaleConfig)
    }
  }, [siteConfig])

  useEffect(() => {
    let mounted = true
    async function load() {
      setLoading(true)
      try {
        const clientCategoryIds = getInterestCategoryIds().slice(0, 5).join(',')
        const clientBrands = getInterestBrands().slice(0, 5).join(',')

        const recoUrl = `/api/recommendations?limit=36${
          clientCategoryIds ? `&categories=${encodeURIComponent(clientCategoryIds)}` : ''
        }${clientBrands ? `&brands=${encodeURIComponent(clientBrands)}` : ''}`

        const [flashRes, featRes, recoRes, bundlesRes] = await Promise.all([
          fetch('/api/products?flash=true&limit=12').then((r) => r.json()).catch(() => ({ products: [] })),
          fetch('/api/products?featured=true&limit=12').then((r) => r.json()).catch(() => ({ products: [] })),
          fetch(recoUrl).then((r) => r.json()).catch(() => ({ products: [] })),
          fetch('/api/bundles').then((r) => r.json()).catch(() => ({ configs: [] })),
        ])
        if (!mounted) return
        setFlashSale(flashRes.products || [])
        setFeatured(featRes.products || [])
        setLatest(recoRes.products || [])
        setBundleConfigs(Array.isArray(bundlesRes.configs) ? bundlesRes.configs : [])
        setIsPersonalized(Boolean(recoRes.personalized))
      } finally {
        if (mounted) setLoading(false)
      }
    }
    load()
    return () => {
      mounted = false
    }
  }, [])

  // Real-time countdown calculation based on parameterized startTime and endTime
  useEffect(() => {
    if (!flashConfig) return

    const updateTimer = () => {
      if (!flashConfig.enabled) {
        setFlashStatus('DISABLED')
        return
      }

      const now = Date.now()
      const start = new Date(flashConfig.startTime).getTime()
      const end = new Date(flashConfig.endTime).getTime()

      if (now < start) {
        setFlashStatus('UPCOMING')
        const diff = Math.max(0, start - now)
        setTimerValues({
          hours: Math.floor(diff / (1000 * 60 * 60)),
          mins: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
          secs: Math.floor((diff % (1000 * 60)) / 1000),
        })
      } else if (now >= end) {
        setFlashStatus('EXPIRED')
        setTimerValues({ hours: 0, mins: 0, secs: 0 })
      } else {
        setFlashStatus('ACTIVE')
        const diff = Math.max(0, end - now)
        setTimerValues({
          hours: Math.floor(diff / (1000 * 60 * 60)),
          mins: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
          secs: Math.floor((diff % (1000 * 60)) / 1000),
        })
      }
    }

    updateTimer()
    const interval = setInterval(updateTimer, 1000)
    return () => clearInterval(interval)
  }, [flashConfig])

  const sideBanners: HeroSideBanner[] = Array.isArray(siteConfig?.heroSideBanners)
    ? siteConfig.heroSideBanners.filter((b: any) => b.active !== false)
    : DEFAULT_HERO_SIDE_BANNERS
  const hasRightSideContent = sideBanners.length > 0

  const adBannersConfig: AdBannersConfig = siteConfig?.adBanners || DEFAULT_AD_BANNERS

  const handleSideBannerClick = (b: HeroSideBanner) => {
    if (b.linkType === 'category') {
      navigate({ name: 'category', categoryId: b.linkValue, categoryName: b.title })
    } else if (b.linkType === 'flash-sale') {
      navigate({ name: 'flash-sale' })
    } else {
      navigate({ name: 'search', query: b.linkValue || 'deals' })
    }
  }

  const renderSideBannerIcon = (iconName?: string) => {
    switch (iconName?.toLowerCase()) {
      case 'truck': return <Truck className="h-5 w-5 text-sky-200" />
      case 'zap': return <Zap className="h-5 w-5 text-sky-200" />
      case 'flame': return <Flame className="h-5 w-5 text-amber-200" />
      case 'sparkles': return <Sparkles className="h-5 w-5 text-sky-200" />
      case 'gift':
      default: return <Gift className="h-5 w-5 text-sky-200" />
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.28 }}
      className="max-w-[1300px] mx-auto px-3 sm:px-4 py-2.5 sm:py-4 space-y-4 sm:space-y-5"
    >
      {/* 1. Hero Carousel + Dynamic Side Value Banners */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: 'easeOut' }}
        className="grid grid-cols-1 lg:grid-cols-4 gap-2 items-stretch"
      >
        <div className={hasRightSideContent ? 'lg:col-span-3' : 'lg:col-span-4'}>
          <HeroSlider />
        </div>
        {hasRightSideContent && (
          <div className="hidden lg:grid grid-rows-2 gap-2 h-full">
            {sideBanners.slice(0, 2).map((banner, idx) => (
              <div
                key={banner.id || idx}
                className={`bg-gradient-to-br ${banner.gradient || (idx === 0 ? 'from-sky-600 to-cyan-600' : 'from-sky-800 to-sky-950')} text-white rounded-xl p-5 flex flex-col justify-between shadow-xs hover:shadow-md transition`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-white/20 backdrop-blur px-2 py-0.5 rounded-full">
                    {banner.tag || 'Special Offer'}
                  </span>
                  {renderSideBannerIcon(banner.icon)}
                </div>
                <div>
                  <h3 className="text-xl sm:text-2xl font-black leading-tight">{banner.title}</h3>
                  <p className="text-xs text-sky-100 mt-1">{banner.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleSideBannerClick(banner)}
                  className="text-xs font-bold text-sky-900 bg-white hover:bg-sky-50 px-3 py-1.5 rounded-md self-start transition shadow-2xs cursor-pointer"
                >
                  {banner.buttonText || 'Claim Voucher →'}
                </button>
              </div>
            ))}
          </div>
        )}
      </motion.section>

      {/* 1.4 Dynamic Custom Flexible Package Builders (GP Flexiplan Style Feature Banners) */}
      {bundleConfigs.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.05, ease: 'easeOut' }}
          className="space-y-2.5"
        >
          {bundleConfigs.length > 1 && (
            <div className="flex items-center justify-between pb-0.5">
              <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-[#0284C7]" />
                Custom Flexi-Package Builders ({bundleConfigs.length})
              </h3>
              <span className="text-[11px] text-slate-500 hidden sm:inline">
                Mix &amp; match items to unlock tiered volume discounts
              </span>
            </div>
          )}

          <div
            className={`grid gap-3 ${
              bundleConfigs.length === 1
                ? 'grid-cols-1'
                : bundleConfigs.length === 2
                  ? 'grid-cols-1 md:grid-cols-2'
                  : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {bundleConfigs.map((bundle) => {
              const normalizedTiers = (bundle.tiers || []).map((t) => ({
                qty: t.minItems ?? t.minQty ?? 0,
                pct: t.discountPercent ?? t.discountPct ?? 0,
              }))
              const sortedTiers = [...normalizedTiers].sort((a, b) => a.qty - b.qty)
              const maxDiscount =
                sortedTiers.length > 0 ? Math.max(...sortedTiers.map((t) => t.pct)) : 0
              const tierSummary = sortedTiers
                .map((t) => `${t.qty}+: ${t.pct}%`)
                .join(' | ')
              const variantLabels = (bundle.variants || [])
                .map((v) => v.label)
                .filter(Boolean)
                .join(' • ')

              return (
                <div
                  key={bundle.slug}
                  onClick={() => navigate({ name: 'flexi-box', slug: bundle.slug })}
                  className="cursor-pointer relative overflow-hidden rounded-2xl p-5 sm:p-6 bg-gradient-to-r from-slate-900 via-indigo-950 to-sky-950 text-white border border-sky-800/50 shadow-sm hover:shadow-lg transition-all duration-300 group flex flex-col justify-between"
                >
                  {bundle.bannerImage && (
                    <div
                      className="absolute right-0 top-0 bottom-0 w-1/3 bg-cover bg-center opacity-20 group-hover:scale-105 transition-transform duration-500 hidden sm:block"
                      style={{ backgroundImage: `url(${bundle.bannerImage})` }}
                    />
                  )}
                  <div
                    className={`relative z-10 flex ${
                      bundleConfigs.length === 1
                        ? 'flex-col md:flex-row md:items-center justify-between gap-4'
                        : 'flex-col justify-between gap-4 h-full'
                    }`}
                  >
                    <div className="space-y-1.5 max-w-xl">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-500/25 border border-sky-400/30 text-sky-300 text-[11px] font-bold">
                        <Sparkles className="h-3 w-3 text-sky-300" />
                        <span>
                          {variantLabels
                            ? `Flexi-Box • ${variantLabels}`
                            : 'GP Flexiplan Inspired • Custom Package Builder'}
                        </span>
                      </div>
                      <h3
                        className={`font-black text-white tracking-tight ${
                          bundleConfigs.length === 1 ? 'text-lg sm:text-2xl' : 'text-base sm:text-lg'
                        }`}
                      >
                        {bundle.title}
                      </h3>
                      <p className="text-xs text-sky-100/80 line-clamp-2">
                        {bundle.subtitle ||
                          'Mix & match your favorite items into one signature box'}
                        {maxDiscount > 0 && (
                          <>
                            {' '}
                            — unlock up to{' '}
                            <strong className="text-emerald-400">{maxDiscount}% Volume Discount</strong>!
                          </>
                        )}
                      </p>
                    </div>

                    <div
                      className={`flex items-center gap-3 shrink-0 ${
                        bundleConfigs.length > 1 ? 'justify-between pt-1 border-t border-white/10' : ''
                      }`}
                    >
                      {tierSummary && (
                        <div className={bundleConfigs.length === 1 ? 'hidden lg:flex flex-col text-right' : 'flex flex-col text-left'}>
                          <span className="text-[10px] text-sky-200 font-semibold">Tiered Savings</span>
                          <span className="text-[11px] font-black text-emerald-400">{tierSummary}</span>
                        </div>
                      )}
                      <span className="bg-sky-500 group-hover:bg-sky-400 text-white font-extrabold text-xs h-9 px-4 sm:px-5 rounded-xl shadow-xs group-hover:translate-x-1 transition-all inline-flex items-center gap-1.5 ml-auto">
                        <span>Build My Box</span>
                        <ChevronRight className="h-4 w-4" />
                      </span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </motion.section>
      )}

      {/* 1.5. Dynamic Promotional & Advertisement Offers Section (Post-Slider) */}
      {adBannersConfig?.enabled !== false && adBannersConfig?.items && adBannersConfig.items.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.08, ease: 'easeOut' }}
          className="space-y-2.5"
        >
          {adBannersConfig.sectionTitle && (
            <div className="flex items-center justify-between pb-0.5">
              <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-[#0284C7]" />
                {adBannersConfig.sectionTitle}
              </h3>
            </div>
          )}
          <div className={`grid grid-cols-1 ${
            adBannersConfig.items.length === 1
              ? 'grid-cols-1'
              : adBannersConfig.items.length === 2
              ? 'sm:grid-cols-2'
              : 'sm:grid-cols-2 lg:grid-cols-3'
          } gap-3 sm:gap-4`}>
            {adBannersConfig.items.map((ad) => (
              <div
                key={ad.id}
                onClick={() => {
                  if (ad.link) navigate({ name: 'search', query: ad.link })
                }}
                className={`relative rounded-xl overflow-hidden p-5 text-white shadow-xs hover:shadow-md transition bg-gradient-to-r ${
                  ad.gradient || 'from-sky-600 via-blue-700 to-indigo-800'
                } flex flex-col justify-between min-h-[140px] group cursor-pointer`}
              >
                {ad.imageUrl && (
                  <img
                    src={ad.imageUrl}
                    alt={ad.title}
                    className="absolute inset-0 w-full h-full object-cover opacity-20 mix-blend-overlay group-hover:scale-105 transition-transform duration-500"
                  />
                )}
                <div className="flex items-center justify-between gap-2 z-10">
                  <span className="text-[10px] font-black uppercase tracking-wider bg-white/20 backdrop-blur-xs px-2.5 py-0.5 rounded-full border border-white/20">
                    {ad.badge || 'PROMOTION'}
                  </span>
                  {ad.code && (
                    <span className="text-[10px] font-mono font-bold bg-amber-400 text-[#075985] px-2 py-0.5 rounded shadow-2xs">
                      CODE: {ad.code}
                    </span>
                  )}
                </div>
                <div className="my-2 z-10">
                  <h4 className="text-base sm:text-lg font-black leading-snug group-hover:translate-x-0.5 transition-transform">
                    {ad.title}
                  </h4>
                  <p className="text-xs text-sky-100 line-clamp-2 mt-1">
                    {ad.subtitle}
                  </p>
                </div>
                <div className="z-10 flex items-center justify-between pt-1 border-t border-white/15">
                  <span className="text-xs font-bold text-white group-hover:underline flex items-center gap-1">
                    {ad.buttonText || 'Claim Offer'} <ChevronRight className="h-3 w-3" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </motion.section>
      )}

      {/* 2. Flash Sale Section (6-in-grid, Parameterized Timer & Link) */}
      {(loading || flashSale.length > 0) && (flashConfig?.enabled ?? true) && (flashStatus === 'ACTIVE' || flashStatus === 'UPCOMING') && (
        <motion.section
          id="sec-flash-sale"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.1, ease: 'easeOut' }}
          className="scroll-mt-32 sm:scroll-mt-36 bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-slate-200/90"
        >
          <div className="flex items-center justify-between mb-4 flex-wrap gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-1.5">
                <Zap className="h-5 w-5 text-sky-600 fill-sky-600" />
                <h2 className="text-base sm:text-lg font-bold text-gray-900">
                  {flashConfig.title || 'Flash Sale'}
                </h2>
              </div>
              <span className="text-xs font-semibold text-sky-600 bg-sky-50 px-2 py-0.5 rounded-full">
                {flashStatus === 'ACTIVE' ? (flashConfig.discountNote || 'On Sale Now') : 'Starts Soon'}
              </span>
              <div className="flex items-center gap-1.5 text-xs text-gray-500 font-medium ml-1 sm:ml-4">
                <span className="hidden sm:inline">
                  {flashStatus === 'ACTIVE' ? 'Ending in' : 'Starts in'}
                </span>
                <div className="flex items-center gap-1 font-mono text-[11px] text-white">
                  <span className="bg-gray-900 px-1.5 py-0.5 rounded font-bold">
                    {String(timerValues.hours).padStart(2, '0')}
                  </span>
                  <span className="text-gray-900 font-bold">:</span>
                  <span className="bg-gray-900 px-1.5 py-0.5 rounded font-bold">
                    {String(timerValues.mins).padStart(2, '0')}
                  </span>
                  <span className="text-gray-900 font-bold">:</span>
                  <span className="bg-gray-900 px-1.5 py-0.5 rounded font-bold">
                    {String(timerValues.secs).padStart(2, '0')}
                  </span>
                </div>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate({ name: 'flash-sale' })}
              className="text-xs font-bold text-sky-600 border-sky-600 hover:bg-sky-50 h-8 px-3"
            >
              SHOP MORE <ChevronRight className="h-3 w-3 ml-0.5" />
            </Button>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-1.5">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-64 rounded-lg" />
              ))}
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
              className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-1.5"
            >
              {flashSale.slice(0, 12).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </motion.div>
          )}
        </motion.section>
      )}

      {/* 3. Featured Products */}
      {(loading || featured.length > 0) && (
        <motion.section
          id="sec-featured"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.14, ease: 'easeOut' }}
          className="scroll-mt-32 sm:scroll-mt-36 bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-slate-200/90"
        >
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-sky-600" />
              <h2 className="text-base sm:text-lg font-bold text-gray-900">Featured Products</h2>
            </div>
            <button
              onClick={() => navigate({ name: 'featured' })}
              className="text-xs font-bold text-sky-600 hover:text-sky-700 hover:underline flex items-center gap-0.5"
            >
              See All <ChevronRight className="h-3 w-3" />
            </button>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-1.5">
              {Array.from({ length: 12 }).map((_, i) => (
                <Skeleton key={i} className="h-64 rounded-lg" />
              ))}
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
              className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-1.5"
            >
              {featured.slice(0, 12).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </motion.div>
          )}
        </motion.section>
      )}

      {/* 4. "Just For You" Catalog Grid (6-in-grid, Centered Load More) */}
      <motion.section
        id="sec-just-for-you"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, delay: 0.18, ease: 'easeOut' }}
        className="scroll-mt-32 sm:scroll-mt-36 bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-slate-200/90"
      >
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Flame className="h-5 w-5 text-sky-600" />
            <h2 className="text-base sm:text-lg font-bold text-gray-900">Just For You</h2>
            {isPersonalized && (
              <span className="text-[10px] font-semibold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-full border border-sky-200 flex items-center gap-1">
                <Sparkles className="h-3 w-3 text-sky-600" /> Personalized for you
              </span>
            )}
          </div>
          <span className="text-xs text-gray-400 hidden sm:inline">Personalized recommendations for you</span>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-1.5">
            {Array.from({ length: 18 }).map((_, i) => (
              <Skeleton key={i} className="h-64 rounded-lg" />
            ))}
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-1.5"
          >
            {latest.slice(0, visibleCount).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </motion.div>
        )}

        {/* Load More Button (Centered) */}
        {!loading && visibleCount < latest.length && (
          <div className="flex justify-center pt-5 pb-1">
            <Button
              variant="outline"
              onClick={() => setVisibleCount((prev) => prev + 12)}
              className="border-2 border-sky-600 text-sky-600 hover:bg-sky-600 hover:text-white font-bold text-xs uppercase tracking-wider px-10 h-10 rounded-md transition-all shadow-xs"
            >
              Load More Products
            </Button>
          </div>
        )}
      </motion.section>

      {/* ===================================================================== */}
      {/* FLOATING SIDE TOOLBAR (Quick Navigation)                              */}
      {/* Floating On-Screen Navigation Controls (Desktop/Tablet) */}
      <aside className="hidden sm:flex fixed right-3 sm:right-5 bottom-16 sm:bottom-20 z-40 bg-white/95 backdrop-blur-xs border border-[#E2E8F0] rounded-xl shadow-lg flex-col divide-y divide-[#E2E8F0] overflow-hidden">
        {/* 1. Scroll to top */}
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center text-slate-500 hover:text-[#0284C7] hover:bg-sky-50 transition cursor-pointer"
          title="Back to Top"
          aria-label="Back to Top"
        >
          <ChevronUp className="h-5 w-5 stroke-[2.5]" />
        </button>

        {/* 2. Jump to Flash Sale Deals */}
        <button
          type="button"
          onClick={() => scrollToSection('sec-flash-sale')}
          className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center text-amber-500 hover:text-amber-600 hover:bg-amber-50 transition cursor-pointer"
          title="Flash Sale Deals"
          aria-label="Flash Sale Deals"
        >
          <Flame className="h-5 w-5 fill-amber-500 text-amber-500" />
        </button>

        {/* 3. Jump to Featured Products */}
        <button
          type="button"
          onClick={() => scrollToSection('sec-featured')}
          className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center text-[#0284C7] hover:text-[#0369A1] hover:bg-sky-50 transition cursor-pointer"
          title="Featured Products"
          aria-label="Featured Products"
        >
          <TrendingUp className="h-5 w-5 stroke-[2.3]" />
        </button>

        {/* 4. Open All Categories Drawer On-Demand */}
        <button
          type="button"
          onClick={() => setCategoryDrawerOpen(true)}
          className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center text-orange-500 hover:text-orange-600 hover:bg-orange-50 transition cursor-pointer"
          title="Browse All Categories"
          aria-label="All Categories"
        >
          <LayoutGrid className="h-5 w-5" />
        </button>

        {/* 5. Jump to Just For You Recommendations */}
        <button
          type="button"
          onClick={() => scrollToSection('sec-just-for-you')}
          className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center text-slate-700 hover:text-[#0284C7] hover:bg-sky-50 transition cursor-pointer"
          title="Just For You Recommendations"
          aria-label="Just For You"
        >
          <User className="h-5 w-5" />
        </button>
      </aside>
    </motion.div>
  )
}
