'use client'

import React, { useEffect, useState, useMemo, useCallback } from 'react'
import { useStore } from '@/lib/store'
import { ProductCard, type ProductFE } from '@/components/ecommerce/product-card'
import {
  Store,
  CheckCircle2,
  Star,
  Clock,
  MessageCircle,
  Share2,
  Search,
  SlidersHorizontal,
  ChevronRight,
  Package,
  Sparkles,
  ShieldCheck,
  Building2,
  Heart,
  Layers,
  X,
  Tag,
} from 'lucide-react'
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from '@/components/ui/carousel'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'
import { copyToClipboard } from '@/lib/clipboard'
import { trackEvent } from '@/lib/visitor'
import { formatBDT } from '@/lib/format'

export function ShopView() {
  const view = useStore((s) => s.view)
  const navigate = useStore((s) => s.navigate)

  const storeIdentifier = view.name === 'shop' ? (view.shopSlug || view.storeName || view.retailerId || '') : ''
  const retailerId = view.name === 'shop' ? view.retailerId : undefined

  const [shopData, setShopData] = useState<any>(null)
  const [products, setProducts] = useState<ProductFE[]>([])
  const [loading, setLoading] = useState(true)
  const [storeQuery, setStoreQuery] = useState('')
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('ALL')
  const [sortBy, setSortBy] = useState<'all' | 'popular' | 'price-asc' | 'price-desc' | 'rating'>('all')
  const [isFollowing, setIsFollowing] = useState(false)
  const [sliderApi, setSliderApi] = useState<CarouselApi>()
  const [sliderCurrent, setSliderCurrent] = useState(0)

  // Autoplay seller slider
  useEffect(() => {
    if (!sliderApi) return
    const sync = () => setSliderCurrent(sliderApi.selectedScrollSnap())
    sliderApi.on('select', sync)
    sync()
    const timer = setInterval(() => sliderApi.scrollNext(), 4500)
    return () => {
      sliderApi.off('select', sync)
      clearInterval(timer)
    }
  }, [sliderApi])

  const goToSellerSlide = useCallback((idx: number) => {
    sliderApi?.scrollTo(idx)
  }, [sliderApi])

  // Fetch shop details and products
  useEffect(() => {
    let isMounted = true
    setLoading(true)

    async function loadShop() {
      try {
        if (!storeIdentifier && !retailerId) {
          setLoading(false)
          return
        }

        // Try direct shop endpoint first
        const shopTarget = storeIdentifier || retailerId || ''
        const shopRes = await fetch(`/api/shops/${encodeURIComponent(shopTarget)}`)
        if (shopRes.ok) {
          const sData = await shopRes.json()
          if (isMounted && sData.ok) {
            setShopData(sData.shop)
            setProducts(sData.products || [])
            trackEvent({
              eventType: 'STORE_VIEW',
              storeName: sData.shop?.storeName || shopTarget,
            })
            setLoading(false)
            return
          }
        }

        // Fallback to /api/products
        let url = '/api/products?limit=60'
        if (retailerId) {
          url += `&retailerId=${encodeURIComponent(retailerId)}`
        }

        const res = await fetch(url)
        const data = await res.json()
        const fetchedList: ProductFE[] = data.products || []

        if (!isMounted) return

        let filtered = fetchedList
        if (retailerId) {
          filtered = fetchedList.filter((p) => p.retailerId === retailerId)
        } else if (storeIdentifier) {
          const norm = storeIdentifier.toLowerCase().replace(/-/g, ' ')
          const matched = fetchedList.filter((p) => {
            const sName = (p.retailer?.storeName || p.retailer?.name || '').toLowerCase()
            const sSlug = (p.retailer?.shopSlug || '').toLowerCase()
            return sName.includes(norm) || norm.includes(sName) || sSlug === storeIdentifier.toLowerCase()
          })
          filtered = matched.length > 0 ? matched : fetchedList
        }

        setProducts(filtered)
        trackEvent({
          eventType: 'STORE_VIEW',
          storeName: storeIdentifier,
        })
      } catch (err) {
        console.error('Failed to load shop products:', err)
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    loadShop()

    return () => {
      isMounted = false
    }
  }, [storeIdentifier, retailerId])

  // Derive store name and retailer information
  const firstProduct = products[0]
  const displayStoreName =
    shopData?.storeName ||
    firstProduct?.retailer?.storeName ||
    firstProduct?.retailer?.name ||
    decodeURIComponent(storeIdentifier).replace(/-/g, ' ') ||
    'Official Retail Hub'

  const shopSlug = shopData?.shopSlug || firstProduct?.retailer?.shopSlug || storeIdentifier
  const shopBanner = shopData?.shopBanner || firstProduct?.retailer?.shopBanner
  const shopBio = shopData?.shopBio || firstProduct?.retailer?.shopBio

  // Categories that this seller has products in
  const sellerCategories = useMemo(() => {
    const map = new Map<string, { id: string; name: string; count: number }>()
    for (const p of products) {
      if (p.category?.id && p.category?.name) {
        const existing = map.get(p.category.id)
        if (existing) existing.count += 1
        else map.set(p.category.id, { id: p.category.id, name: p.category.name, count: 1 })
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count)
  }, [products])

  // Featured / Showcase slides for the Seller View Slider
  const sellerSlides = useMemo(() => {
    if (products.length === 0) return []
    const featured = products.filter((p) => p.isFeatured || p.isFlashSale || (p.comparePrice && p.comparePrice > p.price))
    const pool = featured.length > 0 ? featured : products
    return pool.slice(0, 5)
  }, [products])

  // Filter and sort products
  const displayProducts = useMemo(() => {
    let list = [...products]

    if (selectedCategoryId !== 'ALL') {
      list = list.filter((p) => p.category?.id === selectedCategoryId)
    }

    if (storeQuery.trim()) {
      const q = storeQuery.toLowerCase().trim()
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand?.toLowerCase().includes(q) ||
          p.category?.name.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q) ||
          p.sku?.toLowerCase().includes(q)
      )
    }

    if (sortBy === 'popular') {
      list.sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0))
    } else if (sortBy === 'price-asc') {
      list.sort((a, b) => a.price - b.price)
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => b.price - a.price)
    } else if (sortBy === 'rating') {
      list.sort((a, b) => (b.rating || 0) - (a.rating || 0))
    }

    return list
  }, [products, selectedCategoryId, storeQuery, sortBy])

  return (
    <div className="min-h-screen bg-slate-50/60 pb-16">
      {/* Breadcrumb Navigation */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-[1300px] mx-auto px-3 sm:px-4 py-2.5 text-xs text-slate-500 flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => navigate({ name: 'home' })}
            className="hover:text-[#0284C7] transition"
          >
            Home
          </button>
          <ChevronRight className="h-3 w-3 text-slate-400" />
          <span className="text-slate-400">Stores</span>
          <ChevronRight className="h-3 w-3 text-slate-400" />
          <span className="text-slate-800 font-semibold">{displayStoreName}</span>
        </div>
      </div>

      <div className="max-w-[1300px] mx-auto px-3 sm:px-4 pt-4 sm:pt-6 space-y-6">
        {/* Store Header Banner */}
        <div
          style={shopBanner ? { backgroundImage: `linear-gradient(to right, rgba(7, 89, 133, 0.92), rgba(2, 132, 199, 0.85)), url(${shopBanner})`, backgroundSize: 'cover', backgroundPosition: 'center' } : {}}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#075985] via-[#0284C7] to-[#38BDF8] text-white p-5 sm:p-7 shadow-md"
        >
          {/* Subtle background graphic pattern */}
          <div className="absolute right-0 top-0 bottom-0 opacity-10 pointer-events-none flex items-center pr-10">
            <Store className="w-80 h-80 text-white" />
          </div>

          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
            {/* Store Avatar & Info */}
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white text-[#0284C7] flex items-center justify-center font-black text-2xl sm:text-3xl shadow-lg shrink-0 border-2 border-white/40 overflow-hidden">
                {shopData?.avatar || firstProduct?.retailer?.avatar ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={shopData?.avatar || firstProduct?.retailer?.avatar}
                    alt={displayStoreName}
                    className="w-full h-full object-cover rounded-2xl"
                  />
                ) : (
                  displayStoreName.charAt(0).toUpperCase()
                )}
              </div>

              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-xl sm:text-2xl font-black tracking-tight">{displayStoreName}</h1>
                  <span className="bg-white/20 backdrop-blur-xs text-white text-[11px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 border border-white/25">
                    <CheckCircle2 className="h-3 w-3 text-white fill-emerald-400" />
                    Verified Seller
                  </span>
                  {shopSlug && (
                    <span className="bg-black/25 font-mono text-[11px] text-sky-200 px-2 py-0.5 rounded-full border border-white/10">
                      @{shopSlug}
                    </span>
                  )}
                </div>
                <p className="text-xs text-sky-100 mt-1 max-w-xl leading-relaxed">
                  {shopBio || 'Official registered merchant partner with 100% genuine product warranty & express order fulfillment.'}
                </p>

                {/* Seller Quality Metrics Badges (Real Database Calculation) */}
                <div className="flex items-center gap-4 mt-3 text-xs flex-wrap">
                  <div className="flex items-center gap-1 bg-black/15 px-2.5 py-1 rounded-lg backdrop-blur-2xs">
                    <Star className="h-3.5 w-3.5 text-amber-300 fill-amber-300" />
                    <span className="font-bold text-white">
                      {shopData?.sellerMetrics?.positiveSellerPct !== null && shopData?.sellerMetrics?.positiveSellerPct !== undefined
                        ? `${shopData.sellerMetrics.positiveSellerPct}%`
                        : 'New'}
                    </span>
                    <span className="text-sky-100 text-[11px]">Positive Seller Rating</span>
                  </div>
                  <div className="flex items-center gap-1 bg-black/15 px-2.5 py-1 rounded-lg backdrop-blur-2xs">
                    <Package className="h-3.5 w-3.5 text-emerald-300" />
                    <span className="font-bold text-white">{products.length}</span>
                    <span className="text-sky-100 text-[11px]">Products Listed</span>
                  </div>
                  <div className="flex items-center gap-1 bg-black/15 px-2.5 py-1 rounded-lg backdrop-blur-2xs hidden sm:flex">
                    <MessageCircle className="h-3.5 w-3.5 text-cyan-200" />
                    <span className="font-bold text-white">
                      {shopData?.sellerMetrics?.chatResponsePct !== null && shopData?.sellerMetrics?.chatResponsePct !== undefined
                        ? `${shopData.sellerMetrics.chatResponsePct}%`
                        : 'N/A'}
                    </span>
                    <span className="text-sky-100 text-[11px]">Chat Response</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2 self-stretch md:self-auto justify-end">
              <Button
                type="button"
                onClick={() => {
                  setIsFollowing(!isFollowing)
                  toast.success(isFollowing ? `Unfollowed ${displayStoreName}` : `Now following ${displayStoreName}!`)
                }}
                className={`text-xs font-bold h-9 px-4 rounded-xl transition ${
                  isFollowing
                    ? 'bg-white/20 text-white hover:bg-white/30 border border-white/40'
                    : 'bg-white text-[#0284C7] hover:bg-sky-50 shadow-sm'
                }`}
              >
                <Heart className={`h-3.5 w-3.5 mr-1.5 ${isFollowing ? 'fill-red-500 text-red-500' : ''}`} />
                {isFollowing ? 'Following' : '+ Follow Store'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  const shareUrl = shopSlug
                    ? `${window.location.origin}/shop/${encodeURIComponent(shopSlug)}`
                    : window.location.href
                  copyToClipboard(shareUrl)
                  toast.success(`Shop URL copied: ${shareUrl}`)
                }}
                className="bg-white/10 hover:bg-white/20 text-white border-white/30 h-9 px-3 rounded-xl text-xs flex items-center gap-1.5"
                title="Share store link"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Share</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Seller Showcase Slider (Featured / Top Deals from this Seller) */}
        {!loading && sellerSlides.length > 0 && (
          <div className="relative">
            <Carousel
              opts={{ align: 'start', loop: true }}
              setApi={setSliderApi}
              className="w-full"
            >
              <CarouselContent className="ml-0">
                {sellerSlides.map((slideProduct, idx) => {
                  const hasDiscount = slideProduct.comparePrice && slideProduct.comparePrice > slideProduct.price
                  const discountPct = hasDiscount
                    ? Math.round(((slideProduct.comparePrice! - slideProduct.price) / slideProduct.comparePrice!) * 100)
                    : 0
                  const bgImg = slideProduct.images?.[0]

                  return (
                    <CarouselItem key={slideProduct.id || idx} className="pl-0 basis-full">
                      <div
                        onClick={() => navigate({ name: 'product', productId: slideProduct.id })}
                        className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#075985] via-[#0284C7] to-[#0EA5E9] text-white p-5 sm:p-8 min-h-[200px] sm:min-h-[230px] flex items-center justify-between gap-6 cursor-pointer shadow-sm group"
                      >
                        {bgImg && (
                          <div
                            className="absolute inset-0 bg-cover bg-center opacity-15 group-hover:scale-105 transition-transform duration-500"
                            style={{ backgroundImage: `url(${bgImg})` }}
                            aria-hidden
                          />
                        )}
                        <div className="relative z-10 max-w-xl space-y-2.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] font-bold uppercase tracking-wider bg-white/20 backdrop-blur px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
                              <Sparkles className="h-3 w-3 text-amber-300" />
                              {slideProduct.isFlashSale ? 'Flash Deal' : 'Store Highlight'}
                            </span>
                            {slideProduct.category?.name && (
                              <span className="text-[10px] font-semibold bg-black/20 px-2.5 py-0.5 rounded-full">
                                {slideProduct.category.name}
                              </span>
                            )}
                            {hasDiscount && (
                              <span className="text-[10px] font-black bg-amber-400 text-slate-900 px-2 py-0.5 rounded-full">
                                -{discountPct}% OFF
                              </span>
                            )}
                          </div>

                          <h2 className="text-xl sm:text-3xl font-black leading-tight line-clamp-2">
                            {slideProduct.name}
                          </h2>

                          <div className="flex items-baseline gap-2.5">
                            <span className="text-lg sm:text-2xl font-black text-white">
                              {formatBDT(slideProduct.price)}
                            </span>
                            {hasDiscount && (
                              <span className="text-xs sm:text-sm text-sky-100 line-through opacity-80">
                                {formatBDT(slideProduct.comparePrice!)}
                              </span>
                            )}
                          </div>

                          <div className="pt-1">
                            <Button
                              type="button"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation()
                                navigate({ name: 'product', productId: slideProduct.id })
                              }}
                              className="bg-white text-sky-900 hover:bg-sky-50 font-bold text-xs h-8 px-4 rounded-xl shadow-sm"
                            >
                              Shop Now →
                            </Button>
                          </div>
                        </div>

                        {bgImg && (
                          <div className="hidden sm:block relative z-10 w-36 h-36 md:w-44 md:h-44 rounded-2xl bg-white/95 p-2 shadow-lg shrink-0 overflow-hidden group-hover:scale-105 transition-transform duration-300">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={bgImg}
                              alt={slideProduct.name}
                              className="w-full h-full object-contain rounded-xl"
                            />
                          </div>
                        )}

                        <div className="absolute top-3 right-3 z-10 text-[11px] font-bold bg-black/25 backdrop-blur text-white px-2.5 py-0.5 rounded-full">
                          {idx + 1} / {sellerSlides.length}
                        </div>
                      </div>
                    </CarouselItem>
                  )
                })}
              </CarouselContent>

              {sellerSlides.length > 1 && (
                <>
                  <CarouselPrevious className="hidden md:flex -left-3 bg-white/90 hover:bg-white border-sky-500 text-sky-600" />
                  <CarouselNext className="hidden md:flex -right-3 bg-white/90 hover:bg-white border-sky-500 text-sky-600" />
                </>
              )}
            </Carousel>

            {sellerSlides.length > 1 && (
              <div className="flex justify-center gap-1.5 mt-2.5">
                {sellerSlides.map((s, idx) => (
                  <button
                    key={s.id || idx}
                    type="button"
                    onClick={() => goToSellerSlide(idx)}
                    aria-label={`Go to seller slide ${idx + 1}`}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === sliderCurrent ? 'bg-sky-600 w-6' : 'bg-slate-300 hover:bg-sky-400 w-2'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Seller Categories Bar (Categories that this seller has products in) */}
        {!loading && sellerCategories.length > 0 && (
          <div className="bg-white rounded-xl p-3 sm:p-4 border border-slate-200 shadow-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-sky-600" />
                Categories in {displayStoreName}
              </h3>
              {selectedCategoryId !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId('ALL')}
                  className="text-[11px] font-semibold text-sky-600 hover:underline cursor-pointer"
                >
                  Show All Categories
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedCategoryId('ALL')}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition shrink-0 cursor-pointer ${
                  selectedCategoryId === 'ALL'
                    ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-sky-300 hover:bg-sky-50'
                }`}
              >
                All Categories ({products.length})
              </button>

              {sellerCategories.map((cat) => {
                const isActive = selectedCategoryId === cat.id
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition shrink-0 flex items-center gap-1.5 cursor-pointer ${
                      isActive
                        ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-sky-300 hover:bg-sky-50'
                    }`}
                  >
                    <Tag className={`h-3 w-3 ${isActive ? 'text-white' : 'text-sky-600'}`} />
                    <span>{cat.name}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                        isActive ? 'bg-white/20 text-white' : 'bg-slate-200/70 text-slate-600'
                      }`}
                    >
                      {cat.count}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Filter and In-Store Search Bar */}
        <div className="bg-white rounded-xl p-3 sm:p-4 border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
          {/* In-store search */}
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              type="text"
              value={storeQuery}
              onChange={(e) => setStoreQuery(e.target.value)}
              placeholder={`Search products in ${displayStoreName}...`}
              className="pl-9 pr-8 text-xs h-9 bg-slate-50 border-slate-200 rounded-xl focus-visible:ring-[#0284C7]"
            />
            {storeQuery && (
              <button
                type="button"
                onClick={() => setStoreQuery('')}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Sort Tabs & Products Count */}
          <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0 justify-between md:justify-end text-xs">
            <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-xl shrink-0">
              <button
                type="button"
                onClick={() => setSortBy('all')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                  sortBy === 'all' ? 'bg-white text-[#0284C7] shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All Products ({products.length})
              </button>
              <button
                type="button"
                onClick={() => setSortBy('popular')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                  sortBy === 'popular' ? 'bg-white text-[#0284C7] shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Popular
              </button>
              <button
                type="button"
                onClick={() => setSortBy('price-asc')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                  sortBy === 'price-asc' ? 'bg-white text-[#0284C7] shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Price: Low ↑
              </button>
              <button
                type="button"
                onClick={() => setSortBy('price-desc')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                  sortBy === 'price-desc' ? 'bg-white text-[#0284C7] shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Price: High ↓
              </button>
              <button
                type="button"
                onClick={() => setSortBy('rating')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                  sortBy === 'rating' ? 'bg-white text-[#0284C7] shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Top Rated
              </button>
            </div>
          </div>
        </div>

        {/* 5-Column Product Grid (User Requested: "একটি সারিতে পাঁচটি পণ্য দেখাবে") */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>
              Showing <strong className="text-slate-800">{displayProducts.length}</strong> items in this store
            </span>
            <span className="hidden sm:inline text-slate-400">5 Products per row grid layout</span>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-1.5">
              {Array.from({ length: 15 }).map((_, i) => (
                <Skeleton key={i} className="h-64 rounded-xl" />
              ))}
            </div>
          ) : displayProducts.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
              <Package className="h-12 w-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-800">No products found in this store</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                {storeQuery || selectedCategoryId !== 'ALL'
                  ? `No items matched your filter criteria in ${displayStoreName}. Try clearing your search or category filter.`
                  : 'This seller has not listed any active products yet.'}
              </p>
              {(storeQuery || selectedCategoryId !== 'ALL') && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setStoreQuery('')
                    setSelectedCategoryId('ALL')
                  }}
                  className="mt-4 text-xs"
                >
                  Clear Filters
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-1.5">
              {displayProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

