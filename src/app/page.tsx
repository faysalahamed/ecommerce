'use client'

import { useEffect, useState } from 'react'
import { useStore } from '@/lib/store'
import { Header, type CategoryFE } from '@/components/ecommerce/header'
import { Footer } from '@/components/ecommerce/footer'
import { AuthModal } from '@/components/ecommerce/auth-modal'
import { TrackOrderModal } from '@/components/ecommerce/track-order-modal'
import { CustomerCareModal } from '@/components/ecommerce/customer-care-modal'
import { HomeView } from '@/components/views/home-view'
import { ProductDetailView } from '@/components/views/product-detail-view'
import { ProductListView } from '@/components/views/product-list-view'
import { CartView } from '@/components/views/cart-view'
import { CheckoutView } from '@/components/views/checkout-view'
import { OrderSuccessView } from '@/components/views/order-success-view'
import { WishlistView } from '@/components/views/wishlist-view'
import { DashboardView } from '@/components/views/dashboard-view'
import { LoginView } from '@/components/views/login-view'
import { ProductFormView } from '@/components/views/product-form-view'
import { ShopView } from '@/components/views/shop-view'
import { AboutUsView } from '@/components/views/about-us-view'
import { ContactUsView } from '@/components/views/contact-us-view'
import { FlexiBuilderView } from '@/components/bundles/flexi-builder-view'
import { Button } from '@/components/ui/button'
import { Database, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { motion } from 'framer-motion'
import { BRAND } from '@/lib/brand'
import { urlToView } from '@/lib/store'
import { trackEvent } from '@/lib/visitor'

export default function Home() {
  const view = useStore((s) => s.view)
  const user = useStore((s) => s.user)
  const setUser = useStore((s) => s.setUser)
  const refreshCart = useStore((s) => s.refreshCart)

  const [categories, setCategories] = useState<CategoryFE[]>([])
  const [loading, setLoading] = useState(true)
  const [seeding, setSeeding] = useState(false)
  const [emptyState, setEmptyState] = useState(false)
  const fetchSiteConfig = useStore((s) => s.fetchSiteConfig)

  // Initial load: unblock UI quickly with session check; load categories + site config asynchronously in background
  useEffect(() => {
    let isMounted = true

    async function initSession() {
      try {
        const meRes = await fetch('/api/auth/me')
        const me = await meRes.json()
        if (me.user && isMounted) {
          setUser(me.user)
          refreshCart().catch(() => {})
        }
      } catch (e) {
        console.error('Session init error:', e)
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    initSession()
    // Pre-fetch site config so it's cached before any product view (categories loaded on-demand only)
    fetchSiteConfig()

    // 1. Initial URL deep-linking on first load (e.g. /products/123, /shop/tech-bazar, /about, /contact)
    if (typeof window !== 'undefined') {
      // Capture affiliate referral code if present in URL (e.g. ?ref=AFF-123)
      const urlParams = new URLSearchParams(window.location.search)
      const refCode = urlParams.get('ref') || urlParams.get('affiliate')
      if (refCode) {
        localStorage.setItem('affiliate_ref', refCode.trim().toUpperCase())
      }

      const initialView = urlToView(window.location.pathname, window.location.search)
      if (refCode && (initialView.name === 'home' || initialView.name === 'register')) {
        useStore.getState().navigate({ name: 'register' }, true)
      } else if (initialView.name !== 'home') {
        useStore.getState().navigate(initialView, true)
      } else {
        // Track home page visit
        trackEvent({ eventType: 'PAGE_VIEW', path: '/' })
      }
    }

    // 2. Browser History Back / Forward popstate handler (ensures native browser navigation works properly)
    const handlePopState = (e: PopStateEvent) => {
      const targetView = e.state?.view || urlToView(window.location.pathname, window.location.search)
      useStore.setState({ view: targetView })
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior })
      trackEvent({ eventType: 'PAGE_VIEW', path: window.location.pathname + window.location.search })
    }

    window.addEventListener('popstate', handlePopState)

    return () => {
      isMounted = false
      window.removeEventListener('popstate', handlePopState)
    }
  }, [setUser, refreshCart, fetchSiteConfig])

  const handleSeed = async () => {
    setSeeding(true)
    try {
      const res = await fetch('/api/seed', { method: 'POST' })
      const data = await res.json()
      if (res.ok && data.success) {
        toast.success(`Seeded: ${data.counts.products} products, ${data.counts.categories} categories, ${data.counts.users} users`)
        // Refresh categories
        const catRes = await fetch('/api/categories')
        const catData = await catRes.json()
        setCategories(catData.categories || [])
        setEmptyState(false)
      } else {
        toast.error('Seed failed')
      }
    } catch (e) {
      console.error(e)
      toast.error('Seed failed')
    } finally {
      setSeeding(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
        <Loader2 className="h-8 w-8 text-sky-600 animate-spin mb-3" />
        <p className="text-gray-600 text-sm">Loading {BRAND.name}...</p>
      </div>
    )
  }

  // Empty state — ask user to seed the database
  if (emptyState) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header categories={categories} />
        <main className="flex-1 container mx-auto px-3 py-16 flex items-center justify-center">
          <div className="max-w-md text-center">
            <div className="bg-sky-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Database className="h-10 w-10 text-sky-600" />
            </div>
            <h1 className="text-2xl font-bold mb-3">Welcome to {BRAND.name}</h1>
            <p className="text-gray-600 mb-6">
              The marketplace is empty. Click the button below to seed demo data — categories, products, and demo user accounts (admin, retailer, customer).
            </p>
            <Button
              onClick={handleSeed}
              disabled={seeding}
              className="bg-sky-600 hover:bg-sky-700 text-white"
              size="lg"
            >
              {seeding ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Seeding demo data...
                </>
              ) : (
                <>
                  <Database className="h-4 w-4 mr-2" />
                  Seed Demo Data
                </>
              )}
            </Button>
            <p className="text-xs text-gray-400 mt-4">
              Demo accounts (phone or email): admin@{BRAND.demoEmailDomain} / admin123 • +8801700000002 / retailer123 • +8801700000004 / customer123
            </p>
          </div>
        </main>
        <Footer categories={categories} />
      </div>
    )
  }

  // Dynamic unique view key for smooth transitions between views
  const getViewKey = () => {
    switch (view.name) {
      case 'product':
        return `product-${view.productId || ''}`
      case 'category':
        return `category-${view.categoryId || ''}`
      case 'brand':
        return `brand-${view.brand || ''}`
      case 'search':
        return `search-${view.query || ''}`
      case 'flexi-box':
        return `flexi-box-${view.slug || ''}`
      case 'shop':
        return `shop-${view.shopSlug || ''}`
      case 'dashboard':
        return `dashboard-${view.tab || ''}`
      case 'order-success':
        return `order-success-${view.orderId || ''}`
      case 'product-form':
        return `product-form-${view.productId || 'new'}`
      default:
        return view.name
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F1F5F9]">
      {view.name !== 'dashboard' && <Header categories={categories} />}
      <main className="flex-1 overflow-x-clip">
        <motion.div
          key={getViewKey()}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="w-full"
        >
            {view.name === 'home' && <HomeView categories={categories} />}
            {view.name === 'login' && <LoginView initialMode="login" />}
            {view.name === 'register' && <LoginView initialMode="register" />}
            {view.name === 'product-form' && <ProductFormView productId={view.productId} categories={categories} />}
            {view.name === 'product' && <ProductDetailView />}
            {view.name === 'category' && <ProductListView />}
            {view.name === 'brand' && <ProductListView />}
            {view.name === 'search' && <ProductListView />}
            {view.name === 'flash-sale' && <ProductListView />}
            {view.name === 'featured' && <ProductListView />}
            {view.name === 'cart' && <CartView />}
            {view.name === 'checkout' && <CheckoutView />}
            {view.name === 'order-success' && <OrderSuccessView />}
            {view.name === 'wishlist' && <WishlistView />}
            {view.name === 'shop' && <ShopView />}
            {view.name === 'about' && <AboutUsView />}
            {view.name === 'contact' && <ContactUsView />}
            {view.name === 'flexi-box' && <FlexiBuilderView slug={view.slug} />}
            {view.name === 'dashboard' && <DashboardView categories={categories} />}
          </motion.div>
      </main>
      {view.name !== 'dashboard' && <Footer categories={categories} />}
      <AuthModal />
      <TrackOrderModal />
      <CustomerCareModal />
    </div>
  )
}
