'use client'

import { useEffect, useState, useRef, useCallback } from 'react'
import { useStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ProductCard, type ProductFE } from '@/components/ecommerce/product-card'
import { RequestProductModal } from '@/components/ecommerce/request-product-modal'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Loader2, ArrowDown, CheckCircle2, Flame, TrendingUp, Zap, PackageSearch } from 'lucide-react'
import { trackEvent } from '@/lib/visitor'

const PAGE_SIZE = 24 // Scalable batch size for 100k+ products

export function ProductListView({ initialQuery }: { initialQuery?: string }) {
  const view = useStore((s) => s.view)
  const navigate = useStore((s) => s.navigate)

  const [products, setProducts] = useState<ProductFE[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [sort, setSort] = useState('latest')
  const [requestModalOpen, setRequestModalOpen] = useState(false)

  // Sentinel ref for infinite scroll intersection observer
  const sentinelRef = useRef<HTMLDivElement | null>(null)

  const categoryId = view.name === 'category' ? view.categoryId : undefined
  const categoryName = view.name === 'category' ? view.categoryName : undefined
  const brand = view.name === 'brand' ? view.brand : undefined
  const query = view.name === 'search' ? view.query : initialQuery
  const isFlash = view.name === 'flash-sale'
  const isFeatured = view.name === 'featured'

  const title = isFlash
    ? 'Flash Sale Deals'
    : isFeatured
    ? 'Featured Products'
    : categoryName || (brand ? `Brand: ${brand}` : (query ? `Search: "${query}"` : 'All Products'))

  // Reset and load page 1 whenever filters or sort change
  useEffect(() => {
    let cancelled = false
    setPage(1)
    setProducts([])
    setLoading(true)

    void (async () => {
      const params = new URLSearchParams({
        page: '1',
        limit: String(PAGE_SIZE),
        sort,
      })
      if (categoryId) params.set('categoryId', categoryId)
      if (brand) params.set('brand', brand)
      if (query) params.set('search', query)
      if (isFlash) params.set('flash', 'true')
      if (isFeatured) params.set('featured', 'true')

      try {
        const res = await fetch('/api/products?' + params.toString())
        const data = await res.json()
        if (cancelled) return

        const fetched = data.products || []
        setProducts(fetched)
        setTotal(data.total || fetched.length)
        setHasMore(data.hasMore !== undefined ? data.hasMore : fetched.length === PAGE_SIZE)

        // Track search or category view
        if (query) {
          trackEvent({
            eventType: 'SEARCH',
            query,
            metadata: { count: data.total || fetched.length },
          })
        } else if (categoryId) {
          trackEvent({
            eventType: 'CATEGORY_VIEW',
            path: `/category/${categoryId}`,
            metadata: { categoryName, count: data.total || fetched.length },
          })
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [categoryId, brand, query, isFlash, isFeatured, sort])

  // Load next page (lazy loading / infinite scrolling)
  const loadNextPage = useCallback(async () => {
    if (loading || loadingMore || !hasMore) return
    setLoadingMore(true)
    const nextPage = page + 1

    const params = new URLSearchParams({
      page: String(nextPage),
      limit: String(PAGE_SIZE),
      sort,
    })
    if (categoryId) params.set('categoryId', categoryId)
    if (brand) params.set('brand', brand)
    if (query) params.set('search', query)
    if (isFlash) params.set('flash', 'true')
    if (isFeatured) params.set('featured', 'true')

    try {
      const res = await fetch('/api/products?' + params.toString())
      const data = await res.json()
      const newItems = data.products || []

      setProducts((prev) => {
        // Prevent duplicate IDs if any overlap occurs
        const existingIds = new Set(prev.map((p) => p.id))
        const filteredNew = newItems.filter((p: ProductFE) => !existingIds.has(p.id))
        return [...prev, ...filteredNew]
      })
      setPage(nextPage)
      setTotal(data.total || total)
      setHasMore(data.hasMore !== undefined ? data.hasMore : false)
    } finally {
      setLoadingMore(false)
    }
  }, [loading, loadingMore, hasMore, page, sort, categoryId, brand, query, isFlash, isFeatured, total])

  // Automatic infinite scroll trigger via IntersectionObserver
  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading && !loadingMore) {
          loadNextPage()
        }
      },
      { rootMargin: '400px' } // Pre-fetch 400px before reaching bottom
    )

    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [hasMore, loading, loadingMore, loadNextPage])

  const progressPercent = total > 0 ? Math.min(100, Math.round((products.length / total) * 100)) : 0

  return (
    <div className="max-w-[1300px] mx-auto px-3 sm:px-4 py-5 space-y-4">
      {/* Top Header / Breadcrumb / Sorter */}
      <div className="flex items-center justify-between flex-wrap gap-3 pb-2 border-b border-gray-100">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => navigate({ name: 'home' })}
            className="text-xs sm:text-sm text-gray-500 hover:text-sky-600 transition"
          >
            Home /
          </button>
          <div className="flex items-center gap-2">
            {isFlash && <Flame className="h-5 w-5 text-red-500 fill-red-500 shrink-0" />}
            {isFeatured && <TrendingUp className="h-5 w-5 text-sky-600 shrink-0" />}
            <h1 className="text-lg sm:text-xl font-bold text-gray-900 inline-block">{title}</h1>
          </div>
          <span className="text-xs text-gray-400 ml-1">
            ({total > 0 ? `${total} products` : '0 products'})
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-xs text-gray-500 hidden sm:block">
            Showing <span className="font-semibold text-gray-800">{products.length}</span> of{' '}
            <span className="font-semibold text-gray-800">{total}</span>
          </div>

          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="w-36 sm:w-44 h-9 text-xs">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="latest">Latest</SelectItem>
              <SelectItem value="price-asc">Price: Low to High</SelectItem>
              <SelectItem value="price-desc">Price: High to Low</SelectItem>
              <SelectItem value="popular">Most Popular</SelectItem>
              <SelectItem value="rating">Top Rated</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Flash Sale Banner */}
      {isFlash && (
        <div className="bg-gradient-to-r from-red-600 via-rose-500 to-amber-500 text-white p-4 sm:p-5 rounded-xl shadow-xs flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/20 rounded-lg backdrop-blur-xs">
              <Zap className="h-6 w-6 text-yellow-200 fill-yellow-200" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-wide">FLASH SALE MEGA DEALS</h2>
              <p className="text-xs text-white/90">Exclusive limited-time price drops on top-selling items. Grab them before stock runs out!</p>
            </div>
          </div>
          <span className="text-[11px] font-bold bg-black/25 px-3 py-1 rounded-full uppercase tracking-wider">
            Up to 70% Off
          </span>
        </div>
      )}

      {/* Featured Products Banner */}
      {isFeatured && (
        <div className="bg-gradient-to-r from-sky-600 via-cyan-600 to-indigo-600 text-white p-4 sm:p-5 rounded-xl shadow-xs flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/20 rounded-lg backdrop-blur-xs">
              <TrendingUp className="h-6 w-6 text-white" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-wide">CURATED FEATURED COLLECTION</h2>
              <p className="text-xs text-white/90">Hand-picked bestsellers and trending essentials curated specially for our shoppers.</p>
            </div>
          </div>
          <span className="text-[11px] font-bold bg-white/20 px-3 py-1 rounded-full uppercase tracking-wider">
            Handpicked
          </span>
        </div>
      )}

      {/* Initial Page Loading Skeletons */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-1.5">
          {Array.from({ length: 12 }).map((_, i) => (
            <Skeleton key={i} className="h-72 rounded-lg" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-14 px-4 text-gray-500 space-y-4 bg-white border border-slate-200/80 rounded-2xl shadow-xs max-w-xl mx-auto my-6">
          <div className="w-12 h-12 rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center mx-auto">
            <PackageSearch className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <p className="text-lg font-bold text-gray-900">
              {query ? `No products found for "${query}"` : 'No products found'}
            </p>
            <p className="text-xs text-gray-500 max-w-md mx-auto leading-relaxed">
              Couldn&apos;t find what you&apos;re looking for? Request this product with a picture and details — our team will source it and confirm your purchase request!
            </p>
          </div>
          <div className="flex items-center justify-center gap-2.5 flex-wrap pt-1">
            <Button
              size="sm"
              onClick={() => setRequestModalOpen(true)}
              className="text-xs bg-sky-600 hover:bg-sky-700 text-white gap-1.5 px-4"
            >
              <PackageSearch className="w-3.5 h-3.5" />
              Request This Product
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate({ name: 'home' })}
              className="text-xs border-sky-500 text-sky-600 hover:bg-sky-50"
            >
              Return to Homepage
            </Button>
          </div>
        </div>
      ) : (
        <>
          {/* Products Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-1.5">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>

          {/* Skeletons when lazily loading more */}
          {loadingMore && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-1.5 pt-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={`more-skeleton-${i}`} className="h-72 rounded-lg animate-pulse" />
              ))}
            </div>
          )}

          {/* Lazy Loading Sentinel Target (triggers intersection observer) */}
          <div ref={sentinelRef} className="h-6" />

          {/* Footer Pagination Progress & Manual Button */}
          <div className="py-6 flex flex-col items-center justify-center space-y-2 border-t border-gray-100">
            <div className="text-xs text-gray-500 flex items-center gap-1.5">
              <span>Showing {products.length} of {total} products</span>
              <span className="text-gray-300">&bull;</span>
              <span>{progressPercent}% viewed</span>
            </div>

            {/* Mini Progress Bar */}
            <div className="w-48 h-1.5 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-600 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {hasMore ? (
              <Button
                variant="outline"
                size="sm"
                onClick={loadNextPage}
                disabled={loadingMore}
                className="mt-2 text-xs h-9 px-6 border-sky-500 text-sky-600 hover:bg-sky-50 font-semibold"
              >
                {loadingMore ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Loading more products...
                  </>
                ) : (
                  <>
                    <ArrowDown className="h-3.5 w-3.5 mr-1.5" /> Load More Products
                  </>
                )}
              </Button>
            ) : (
              <div className="text-xs text-gray-400 flex flex-col items-center gap-2 pt-2">
                <div className="flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  <span>You have viewed all {total} products</span>
                </div>
                <button
                  type="button"
                  onClick={() => setRequestModalOpen(true)}
                  className="text-sky-600 hover:text-sky-700 font-semibold inline-flex items-center gap-1 hover:underline cursor-pointer"
                >
                  <PackageSearch className="w-3.5 h-3.5" />
                  Didn&apos;t find what you need? Request a product with photo &amp; details
                </button>
              </div>
            )}
          </div>
        </>
      )}

      <RequestProductModal
        open={requestModalOpen}
        onOpenChange={setRequestModalOpen}
        initialProductName={query || ''}
      />
    </div>
  )
}
