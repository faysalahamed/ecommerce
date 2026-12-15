import { create } from 'zustand'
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
import { trackEvent } from '@/lib/visitor'

export type View =
  | { name: 'home' }
  | { name: 'login' }
  | { name: 'register' }
  | { name: 'product-form'; productId?: string }
  | { name: 'product'; productId: string }
  | { name: 'category'; categoryId: string; categoryName?: string }
  | { name: 'brand'; brand: string }
  | { name: 'search'; query: string }
  | { name: 'shop'; storeName?: string; retailerId?: string; shopSlug?: string }
  | { name: 'flash-sale' }
  | { name: 'featured' }
  | { name: 'cart' }
  | { name: 'checkout' }
  | { name: 'order-success'; orderId: string }
  | { name: 'wishlist' }
  | { name: 'dashboard'; tab?: string }
  | { name: 'about' }
  | { name: 'contact' }
  | { name: 'flexi-box'; slug: string }

export function viewToUrl(v: View): string {
  switch (v.name) {
    case 'home':
      return '/'
    case 'product':
      return `/products/${v.productId}`
    case 'shop':
      return `/shop/${encodeURIComponent(v.shopSlug || v.storeName || v.retailerId || 'store')}`
    case 'category':
      return `/category/${v.categoryId}`
    case 'brand':
      return `/brand/${encodeURIComponent(v.brand)}`
    case 'search':
      return `/search?q=${encodeURIComponent(v.query)}`
    case 'flash-sale':
      return '/flash-sale'
    case 'featured':
      return '/featured'
    case 'cart':
      return '/cart'
    case 'checkout':
      return '/checkout'
    case 'order-success':
      return `/order-success/${v.orderId}`
    case 'wishlist':
      return '/wishlist'
    case 'dashboard':
      return v.tab ? `/dashboard?tab=${encodeURIComponent(v.tab)}` : '/dashboard'
    case 'about':
      return '/about'
    case 'contact':
      return '/contact'
    case 'flexi-box':
      return `/flexi-box/${encodeURIComponent(v.slug)}`
    case 'login':
      return '/login'
    case 'register':
      return '/register'
    case 'product-form':
      return v.productId ? `/dashboard/products/${v.productId}` : '/dashboard/products/new'
    default:
      return '/'
  }
}

export function urlToView(pathname: string, search: string): View {
  const p = pathname.toLowerCase()
  const params = new URLSearchParams(search)

  if (p === '/' || p === '') return { name: 'home' }
  if (p === '/about') return { name: 'about' }
  if (p === '/contact') return { name: 'contact' }
  if (p === '/cart') return { name: 'cart' }
  if (p === '/checkout') return { name: 'checkout' }
  if (p === '/wishlist') return { name: 'wishlist' }
  if (p === '/dashboard') {
    const tab = params.get('tab') || undefined
    return { name: 'dashboard', tab }
  }
  if (p === '/flash-sale') return { name: 'flash-sale' }
  if (p === '/featured') return { name: 'featured' }
  if (p === '/login') return { name: 'login' }
  if (p === '/register') return { name: 'register' }

  if (p === '/search') {
    const q = params.get('q') || ''
    return { name: 'search', query: q }
  }

  // /products/:id or /product/:id
  const productMatch = pathname.match(/^\/(?:products|product)\/([^/?#]+)/i)
  if (productMatch) {
    return { name: 'product', productId: productMatch[1] }
  }

  // /shop/:storeName
  const shopMatch = pathname.match(/^\/shop\/([^/?#]+)/i)
  if (shopMatch) {
    const rawStore = decodeURIComponent(shopMatch[1])
    return { name: 'shop', shopSlug: rawStore, storeName: rawStore }
  }

  // /flexi-box/:slug
  const flexiMatch = pathname.match(/^\/flexi-box\/([^/?#]+)/i)
  if (flexiMatch) {
    return { name: 'flexi-box', slug: decodeURIComponent(flexiMatch[1]) }
  }

  // /category/:id
  const catMatch = pathname.match(/^\/category\/([^/?#]+)/i)
  if (catMatch) {
    return { name: 'category', categoryId: catMatch[1] }
  }

  // /brand/:brand
  const brandMatch = pathname.match(/^\/brand\/([^/?#]+)/i)
  if (brandMatch) {
    return { name: 'brand', brand: decodeURIComponent(brandMatch[1]) }
  }

  // /order-success/:id
  const orderMatch = pathname.match(/^\/order-success\/([^/?#]+)/i)
  if (orderMatch) {
    return { name: 'order-success', orderId: orderMatch[1] }
  }

  // /dashboard/products/new
  if (p.startsWith('/dashboard/products')) {
    const editMatch = pathname.match(/^\/dashboard\/products\/([^/?#]+)/i)
    const id = editMatch && editMatch[1] !== 'new' ? editMatch[1] : undefined
    return { name: 'product-form', productId: id }
  }

  return { name: 'home' }
}

export type AuthModalMode = 'login' | 'register' | null

export interface CartItemFE {
  id: string
  productId?: string | null
  quantity: number
  product?: {
    id: string
    name: string
    price: number
    comparePrice?: number | null
    images: string[]
    stock: number
    categoryId?: string | null
  } | null
  isBundle?: boolean
  bundleConfigId?: string | null
  bundleName?: string | null
  bundlePrice?: number | null
  bundleOriginalPrice?: number | null
  bundleDiscountPercent?: number | null
  bundleItems?: any[] | null
}

export interface UserFE {
  id: string
  email?: string | null
  phone: string
  name: string
  role: 'ADMIN' | 'ORDER_MANAGER' | 'RETAILER' | 'CUSTOMER' | string
  effectiveMenus?: string[]
  effectiveRights?: string[]
  phoneVerified?: boolean
  address?: string | null
  dateOfBirth?: string | null
  maritalStatus?: string | null
  marriageDay?: string | null
  occupation?: string | null
  storeName?: string | null
  storeOwnerId?: string | null
  storeRole?: string | null
  avatar?: string | null
  shopSlug?: string | null
  shopBanner?: string | null
  shopBio?: string | null
  affiliateCode?: string | null
  affiliateCommissionRate?: number | null
  affiliateBalance?: number | null
  referredById?: string | null
  createdAt?: string | Date | null
}

interface StoreState {
  view: View
  history: View[]
  navigate: (v: View, replace?: boolean) => void
  goBack: () => void

  user: UserFE | null
  setUser: (u: UserFE | null) => void

  authModal: AuthModalMode
  openAuth: (mode: 'login' | 'register') => void
  closeAuth: () => void

  categoryDrawerOpen: boolean
  setCategoryDrawerOpen: (open: boolean) => void

  trackOrderModalOpen: boolean
  setTrackOrderModalOpen: (open: boolean) => void

  helpModalOpen: boolean
  setHelpModalOpen: (open: boolean) => void

  cartCount: number
  cartItems: CartItemFE[]
  setCart: (items: CartItemFE[]) => void
  refreshCart: () => Promise<void>

  searchQuery: string
  setSearchQuery: (q: string) => void

  // Cached site config (shared across all views)
  siteConfig: {
    promoBanner: { title: string; tag?: string } | null
    deliveryConfig: DeliveryConfig
    deliveryLocations: DeliveryLocation[]
    deliveryHubs: DeliveryHub[]
    heroSlides: any
    flashSaleConfig: any
    topbarConfig: TopbarConfig
    heroSideBanners?: HeroSideBanner[] | null
    adBanners?: AdBannersConfig | null
    customerCareConfig?: CustomerCareConfig | null
    aboutUsConfig?: AboutUsConfig | null
    contactUsConfig?: ContactUsConfig | null
    otpEnabled: boolean
  } | null
  siteConfigLoading: boolean
  fetchSiteConfig: (forceRefresh?: boolean) => Promise<void>

  // Product detail cache (avoids re-fetching already viewed products)
  productCache: Map<string, { product: any; related: any[]; timestamp: number }>
  getCachedProduct: (id: string) => { product: any; related: any[] } | null
  setCachedProduct: (id: string, product: any, related: any[]) => void
  prefetchProduct: (id: string) => void
  seedProductPreview: (product: any) => void
}

export const useStore = create<StoreState>((set, get) => ({
  view: { name: 'home' },
  history: [{ name: 'home' }],

  navigate: (v, replace = false) => {
    const hist = get().history
    set({ view: v, history: replace ? hist : [...hist, v] })
    if (typeof window !== 'undefined') {
      const url = viewToUrl(v)
      try {
        const currentPath = window.location.pathname + window.location.search
        if (currentPath !== url) {
          if (replace) {
            window.history.replaceState({ view: v }, '', url)
          } else {
            window.history.pushState({ view: v }, '', url)
          }
        }
      } catch (e) {
        // Safe fallback in restrictive iframes/sandboxes
      }
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior })

      // Auto-record page view analytics
      trackEvent({
        eventType: 'PAGE_VIEW',
        path: url,
      })
    }
  },

  goBack: () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      window.history.back()
    } else {
      const hist = get().history
      if (hist.length > 1) {
        const newHist = hist.slice(0, -1)
        const prev = newHist[newHist.length - 1]
        set({ view: prev, history: newHist })
        if (typeof window !== 'undefined') {
          const url = viewToUrl(prev)
          window.history.replaceState({ view: prev }, '', url)
          window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior })
        }
      } else {
        set({ view: { name: 'home' }, history: [{ name: 'home' }] })
        if (typeof window !== 'undefined') {
          window.history.replaceState({ view: { name: 'home' } }, '', '/')
          window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior })
        }
      }
    }
  },

  user: null,
  setUser: (u) => set({ user: u }),

  authModal: null,
  openAuth: (mode) => set({ authModal: mode }),
  closeAuth: () => set({ authModal: null }),

  categoryDrawerOpen: false,
  setCategoryDrawerOpen: (open) => set({ categoryDrawerOpen: open }),

  trackOrderModalOpen: false,
  setTrackOrderModalOpen: (open) => set({ trackOrderModalOpen: open }),

  helpModalOpen: false,
  setHelpModalOpen: (open) => set({ helpModalOpen: open }),

  cartCount: 0,
  cartItems: [],
  setCart: (items) =>
    set({
      cartItems: items,
      cartCount: items.reduce((s, i) => s + i.quantity, 0),
    }),

  refreshCart: async () => {
    try {
      const res = await fetch('/api/cart')
      if (res.status === 401) {
        // Session expired or stale — clear user state and empty cart.
        // Don't toast here (would be noisy on every page load); the user
        // will see the login prompt the next time they try an authed action.
        set({ user: null, cartItems: [], cartCount: 0 })
        return
      }
      const data = await res.json()
      const items = data.items || []
      set({
        cartItems: items,
        cartCount: items.reduce((s: number, i: CartItemFE) => s + i.quantity, 0),
      })
    } catch {
      // not logged in or network error
      set({ cartItems: [], cartCount: 0 })
    }
  },

  searchQuery: '',
  setSearchQuery: (q) => {
    set({ searchQuery: q })
    if (q.trim()) {
      get().navigate({ name: 'search', query: q.trim() })
    }
  },

  // Site config — fetched once, cached globally
  siteConfig: null,
  siteConfigLoading: false,
  fetchSiteConfig: async (forceRefresh = false) => {
    // Don't re-fetch if already loaded or loading, unless forceRefresh is true
    if (!forceRefresh && (get().siteConfig || get().siteConfigLoading)) return
    set({ siteConfigLoading: true })
    try {
      const res = await fetch('/api/config')
      const data = await res.json()
      set({
        siteConfig: {
          promoBanner: data.promoBanner || null,
          deliveryConfig: data.deliveryConfig || DEFAULT_DELIVERY_CONFIG,
          deliveryLocations: data.deliveryLocations || DEFAULT_DELIVERY_LOCATIONS,
          deliveryHubs: data.deliveryHubs || DEFAULT_DELIVERY_HUBS,
          heroSlides: data.heroSlides || null,
          flashSaleConfig: data.flashSaleConfig || null,
          topbarConfig: data.topbarConfig || DEFAULT_TOPBAR_CONFIG,
          heroSideBanners: data.heroSideBanners || DEFAULT_HERO_SIDE_BANNERS,
          adBanners: data.adBanners || DEFAULT_AD_BANNERS,
          customerCareConfig: data.customerCareConfig || DEFAULT_CUSTOMER_CARE_CONFIG,
          aboutUsConfig: data.aboutUsConfig || DEFAULT_ABOUT_US_CONFIG,
          contactUsConfig: data.contactUsConfig || DEFAULT_CONTACT_US_CONFIG,
          otpEnabled: data.otpEnabled ?? true,
        },
        siteConfigLoading: false,
      })
    } catch {
      set({ siteConfigLoading: false })
    }
  },

  // Product detail cache — 5 minute TTL, max 30 products
  productCache: new Map(),
  getCachedProduct: (id: string) => {
    const cache = get().productCache
    const entry = cache.get(id)
    if (!entry) return null
    // Expire after 5 minutes
    if (Date.now() - entry.timestamp > 5 * 60 * 1000) {
      cache.delete(id)
      return null
    }
    return { product: entry.product, related: entry.related }
  },
  setCachedProduct: (id: string, product: any, related: any[]) => {
    const cache = new Map(get().productCache)
    // Evict oldest if cache exceeds 30 entries
    if (cache.size >= 30) {
      const oldestKey = cache.keys().next().value
      if (oldestKey) cache.delete(oldestKey)
    }
    cache.set(id, { product, related, timestamp: Date.now() })
    set({ productCache: cache })
  },

  // Prefetch product on hover so navigation has 0ms perceived latency
  prefetchProduct: (id: string) => {
    if (!id) return
    const cache = get().productCache
    const entry = cache.get(id)
    if (entry && Date.now() - entry.timestamp <= 5 * 60 * 1000) return

    fetch(`/api/products/${id}`)
      .then((r) => r.json())
      .then((data) => {
        if (data?.product) {
          get().setCachedProduct(id, data.product, data.related || [])
        }
      })
      .catch(() => { })
  },

  // Seed product preview with available data from ProductCard so ProductDetailView
  // renders instantly upon click instead of showing blank skeletons
  seedProductPreview: (product: any) => {
    if (!product?.id) return
    const cache = get().productCache
    const existing = cache.get(product.id)
    if (!existing) {
      get().setCachedProduct(product.id, product, [])
    }
  },
}))
