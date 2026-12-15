'use client'

import { useEffect, useState } from 'react'
import { useStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Badge } from '@/components/ui/badge'
import {
  ShoppingCart,
  User,
  Search,
  Menu,
  Heart,
  LayoutDashboard,
  LogOut,
  Package,
  Store,
  UserCog,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Loader2,
  FolderTree,
  Globe,
  X,
  Headphones,
  ShieldCheck,
  Truck,
  ShoppingBag,
  PackageSearch,
} from 'lucide-react'
import { RequestProductModal } from '@/components/ecommerce/request-product-modal'
import { toast } from 'sonner'
import { motion, AnimatePresence } from 'framer-motion'
import { BRAND } from '@/lib/brand'
import { trackEvent } from '@/lib/visitor'
import { DEFAULT_TOPBAR_CONFIG } from '@/lib/topbar'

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

const DEFAULT_DEPARTMENTS = [
  'Electronics',
  'Fashion',
  'Home & Living',
  'Groceries',
  'Beauty & Health',
  'Smartphones',
  'Books',
]

export interface CategoryFE {
  id: string
  name: string
  slug: string
  icon: string | null
  children: CategoryFE[]
}

export function Header({ categories = [] }: { categories?: CategoryFE[] }) {
  const {
    navigate,
    user,
    setUser,
    openAuth,
    cartCount,
    siteConfig,
    categoryDrawerOpen,
    setCategoryDrawerOpen,
    setTrackOrderModalOpen,
    setHelpModalOpen,
  } = useStore()

  const topbar = siteConfig?.topbarConfig || DEFAULT_TOPBAR_CONFIG

  const [localQuery, setLocalQuery] = useState('')
  const [catSearch, setCatSearch] = useState('')
  const [localCategories, setLocalCategories] = useState(categories || [])
  const [loadingCategories, setLoadingCategories] = useState(false)
  const [expandedCatIds, setExpandedCatIds] = useState<Set<string>>(new Set())
  const [requestProductOpen, setRequestProductOpen] = useState(false)

  // On-demand category loader: Only fetches when user opens drawer / requests it
  const loadCategories = async () => {
    if (loadingCategories || localCategories.length > 0) return
    setLoadingCategories(true)
    try {
      const r = await fetch('/api/categories')
      const d = await r.json()
      setLocalCategories(d.categories || [])
    } catch (e) {
      console.error('Failed to load categories:', e)
    } finally {
      setLoadingCategories(false)
    }
  }

  // Sync if parent page ever provides categories
  useEffect(() => {
    if (categories && categories.length > 0) {
      setLocalCategories(categories)
    }
  }, [categories])

  // On-demand: when user opens category menu, load immediately if not loaded
  useEffect(() => {
    if (categoryDrawerOpen && localCategories.length === 0) {
      loadCategories()
    }
  }, [categoryDrawerOpen, localCategories.length])

  const toggleExpand = (catId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setExpandedCatIds((prev) => {
      const next = new Set(prev)
      if (next.has(catId)) {
        next.delete(catId)
      } else {
        next.add(catId)
      }
      return next
    })
  }

  const handleSelectCategory = (catId: string, catName: string) => {
    setCategoryDrawerOpen(false)
    navigate({ name: 'category', categoryId: catId, categoryName: catName })
  }

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    setUser(null)
    toast.success('Logged out successfully')
    navigate({ name: 'home' })
  }

  const onSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = localQuery.trim()
    if (trimmed) {
      trackEvent({
        eventType: 'SEARCH',
        query: trimmed,
        path: `/search?q=${encodeURIComponent(trimmed)}`,
      })
      navigate({ name: 'search', query: trimmed })
    }
  }

  const filteredCategories = localCategories.filter((c) => {
    if (!catSearch.trim()) return true
    const q = catSearch.toLowerCase().trim()
    const matchParent = c.name.toLowerCase().includes(q)
    const matchChild = c.children?.some((child) => child.name.toLowerCase().includes(q))
    return matchParent || matchChild
  })

  return (
    <header className="sticky top-0 z-40 w-full shadow-xs bg-white">
      {/* ===================================================================== */}
      {/* ROW 1: SOFT ICE-BLUE TOP UTILITY BAR (Matching Reference Image)       */}
      {/* ===================================================================== */}
      {topbar.enabled && (
        <div className="hidden md:block bg-[#EAF3FC] border-b border-sky-100 text-[11px] font-medium text-slate-700">
          <div className="max-w-[1300px] mx-auto px-3 sm:px-4 py-1.5 flex items-center justify-between gap-4">
            {/* Left Info Items: Helpline | Safe & Secure | Free Delivery */}
            <div className="flex items-center gap-3.5 min-w-0">
              {topbar.showContactPhone !== false && (
                <a
                  href={`tel:${(siteConfig?.customerCareConfig?.helpline || topbar.contactPhone || BRAND.contactPhone).replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-1.5 text-slate-700 hover:text-sky-700 transition whitespace-nowrap"
                  title="Customer Helpline"
                >
                  <Headphones className="h-3.5 w-3.5 text-sky-700 shrink-0" />
                  <span>Helpline: {siteConfig?.customerCareConfig?.helpline || topbar.contactPhone || BRAND.contactPhone}</span>
                </a>
              )}

              <span className="text-slate-300">|</span>

              <span className="inline-flex items-center gap-1.5 text-slate-700 whitespace-nowrap">
                <ShieldCheck className="h-3.5 w-3.5 text-sky-700 shrink-0" />
                <span>Safe &amp; Secure Shopping</span>
              </span>

              {(topbar.showFreeDeliveryBadge !== false || (siteConfig?.deliveryConfig?.freeDeliveryThreshold ?? 0) > 0) && (
                <>
                  <span className="text-slate-300 hidden lg:inline">|</span>
                  <span className="hidden lg:inline-flex items-center gap-1.5 text-slate-700 whitespace-nowrap">
                    <Truck className="h-3.5 w-3.5 text-sky-700 shrink-0" />
                    <span>
                      {(siteConfig?.deliveryConfig?.freeDeliveryThreshold ?? 0) > 0 &&
                      (!topbar.subBarFreeDeliveryText ||
                        topbar.subBarFreeDeliveryText === DEFAULT_TOPBAR_CONFIG.subBarFreeDeliveryText)
                        ? `Free Delivery Over ৳${siteConfig!.deliveryConfig!.freeDeliveryThreshold!.toLocaleString()}`
                        : topbar.subBarFreeDeliveryText?.replace(/^🚚\s*/, '') || 'Free Delivery Over ৳1,000'}
                    </span>
                  </span>
                </>
              )}
            </div>

            {/* Right Utility Links: Language | Track My Order | Help */}
            <div className="flex items-center gap-3.5 text-slate-700 shrink-0">
              <button
                type="button"
                onClick={() => toast.success('Language: English / বাংলা')}
                className="inline-flex items-center gap-1 hover:text-sky-700 transition cursor-pointer font-medium"
              >
                <Globe className="h-3.5 w-3.5 text-slate-500" />
                <span>English</span>
                <ChevronDown className="h-3 w-3 text-slate-500" />
              </button>

              {topbar.showTrackOrder !== false && (
                <>
                  <span className="text-slate-300">|</span>
                  <button
                    type="button"
                    onClick={() => setTrackOrderModalOpen(true)}
                    className="hover:text-sky-700 transition cursor-pointer font-medium whitespace-nowrap"
                  >
                    {topbar.trackOrderText || 'Track My Order'}
                  </button>
                </>
              )}

              {topbar.showHelp !== false && (
                <>
                  <span className="text-slate-300">|</span>
                  <button
                    type="button"
                    onClick={() => setHelpModalOpen(true)}
                    className="hover:text-sky-700 transition cursor-pointer font-medium whitespace-nowrap"
                  >
                    Help
                  </button>
                </>
              )}

              <span className="text-slate-300">|</span>
              <button
                type="button"
                onClick={() => setRequestProductOpen(true)}
                className="hover:text-sky-700 transition cursor-pointer font-semibold text-sky-700 whitespace-nowrap inline-flex items-center gap-1"
              >
                <PackageSearch className="w-3 h-3" />
                Request Product
              </button>

              {topbar.showBecomeSeller && !user && (
                <>
                  <span className="text-slate-300 hidden xl:inline">|</span>
                  <button
                    type="button"
                    onClick={() => navigate({ name: 'register' })}
                    className="hidden xl:inline hover:text-sky-700 transition cursor-pointer font-semibold text-sky-700 whitespace-nowrap"
                  >
                    {topbar.becomeSellerText || 'Become a Seller'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* ROW 2: CLEAN WHITE MAIN HEADER (Logo, Pill Search, Wishlist/Cart/User)*/}
      {/* ===================================================================== */}
      <div className="bg-white border-b border-slate-200/80">
        <div className="max-w-[1300px] mx-auto px-3 sm:px-4 py-2.5 sm:py-3.5">
          <div className="flex items-center justify-between gap-3 sm:gap-6">
            {/* 1. Left: Mobile Menu Toggle + Brand Logo with Tagline */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCategoryDrawerOpen(true)}
                className="md:hidden text-slate-700 hover:text-sky-600 p-1.5 rounded-lg hover:bg-slate-100 transition cursor-pointer"
                title="Open Navigation Menu"
                aria-label="Open Navigation Menu"
              >
                <Menu className="h-5 w-5 stroke-[2.2]" />
              </button>

              <button
                type="button"
                onClick={() => navigate({ name: 'home' })}
                className="flex items-center gap-2.5 select-none text-left group cursor-pointer"
                aria-label="Go to home"
              >
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-sky-500 to-sky-600 text-white flex items-center justify-center shadow-xs shrink-0 group-hover:scale-105 transition-transform">
                  <ShoppingBag className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-lg sm:text-2xl font-black tracking-tight leading-none">
                    <span className="text-slate-900">Shop</span>
                    <span className="text-sky-600">Zilla</span>
                  </div>
                  <div className="hidden sm:block text-[10px] font-medium text-slate-500 mt-0.5">
                    {BRAND.tagline || 'Shop Smart. Live Better.'}
                  </div>
                </div>
              </button>
            </div>

            {/* 2. Center: Pill-Shaped Search Box with Blue Search Button */}
            <div className="flex-1 max-w-[600px] mx-1 sm:mx-auto">
              <form
                onSubmit={onSearchSubmit}
                className="relative w-full flex items-center rounded-full bg-slate-50 border border-slate-200/90 p-1 pl-3.5 sm:pl-4 focus-within:bg-white focus-within:border-sky-400 focus-within:ring-2 focus-within:ring-sky-100 transition-all shadow-2xs"
              >
                <Search className="h-4 w-4 text-slate-400 shrink-0 mr-2" />
                <input
                  type="text"
                  value={localQuery}
                  onChange={(e) => setLocalQuery(e.target.value)}
                  placeholder={`Search in ${BRAND.name}...`}
                  className="w-full h-8 sm:h-9 bg-transparent text-xs sm:text-sm text-slate-800 outline-none placeholder:text-slate-400"
                />
                <button
                  type="submit"
                  className="bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs sm:text-sm px-4 sm:px-6 h-8 sm:h-9 rounded-full shrink-0 transition cursor-pointer shadow-xs"
                >
                  Search
                </button>
              </form>
            </div>

            {/* 3. Right: Wishlist Circle, Cart Circle, and User Account Pill */}
            <div className="flex items-center gap-2.5 sm:gap-5 shrink-0">
              {/* Wishlist Shortcut */}
              <button
                type="button"
                onClick={() => {
                  if (user) {
                    navigate({ name: 'wishlist' })
                  } else {
                    openAuth('login')
                  }
                }}
                className="hidden sm:flex flex-col items-center group cursor-pointer"
                title="My Wishlist"
              >
                <div className="relative w-9 h-9 rounded-full bg-slate-50 border border-slate-200 group-hover:border-sky-300 group-hover:bg-sky-50 flex items-center justify-center transition">
                  <Heart className="h-4 w-4 text-slate-700 group-hover:text-sky-600 transition" />
                </div>
                <span className="text-[10px] font-semibold text-slate-600 mt-0.5 group-hover:text-sky-700">
                  Wishlist
                </span>
              </button>

              {/* Cart Shortcut with Pop Badge */}
              <button
                type="button"
                onClick={() => navigate({ name: 'cart' })}
                className="flex flex-col items-center group cursor-pointer active:scale-95"
                title="Shopping Cart"
              >
                <div className="relative w-9 h-9 rounded-full bg-slate-50 border border-slate-200 group-hover:border-sky-300 group-hover:bg-sky-50 flex items-center justify-center transition">
                  <ShoppingCart className="h-4 w-4 text-slate-700 group-hover:text-sky-600 transition" />
                  <AnimatePresence>
                    <motion.span
                      key={cartCount}
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                      className="absolute -top-1 -right-1 bg-rose-500 text-white text-[9px] font-bold rounded-full h-4 min-w-[16px] px-1 flex items-center justify-center shadow-xs select-none"
                    >
                      {cartCount > 99 ? '99+' : cartCount}
                    </motion.span>
                  </AnimatePresence>
                </div>
                <span className="hidden sm:block text-[10px] font-semibold text-slate-600 mt-0.5 group-hover:text-sky-700">
                  Cart
                </span>
              </button>

              {/* User Account Dropdown / Login Trigger */}
              {user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-full hover:bg-slate-50 transition cursor-pointer"
                    >
                      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-sky-600 text-white flex items-center justify-center font-bold text-xs overflow-hidden shrink-0 border border-sky-200 shadow-2xs">
                        {user.avatar ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                        ) : (
                          user.name.slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <div className="hidden md:flex flex-col text-left">
                        <span className="text-xs font-bold text-slate-900 flex items-center gap-0.5 leading-tight">
                          Hi, {user.name.split(' ')[0]}
                          <ChevronDown className="h-3 w-3 text-slate-500" />
                        </span>
                        <span className="text-[10px] font-medium text-slate-500 leading-tight">
                          {user.role === 'ADMIN' ? 'Admin Panel' : user.role === 'RETAILER' ? 'Seller Hub' : 'My Account'}
                        </span>
                      </div>
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56 text-[#1E293B] shadow-xl border-[#E2E8F0] z-50">
                    <DropdownMenuLabel className="flex flex-col">
                      <span className="font-bold">{user.name}</span>
                      <span className="text-xs text-slate-500 font-normal">{user.phone || user.email}</span>
                      <Badge variant="outline" className="mt-1 w-fit capitalize text-[10px] bg-sky-50 text-[#0284C7] border-sky-200">
                        {user.role.toLowerCase()}
                      </Badge>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => navigate({ name: 'dashboard' })}>
                      <LayoutDashboard className="mr-2 h-4 w-4 text-[#0284C7]" /> Dashboard
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate({ name: 'dashboard', tab: 'profile' })}>
                      <UserCog className="mr-2 h-4 w-4 text-[#0284C7]" /> Profile &amp; Security
                    </DropdownMenuItem>
                    {user.role === 'CUSTOMER' && (
                      <>
                        <DropdownMenuItem onClick={() => navigate({ name: 'dashboard' })}>
                          <Package className="mr-2 h-4 w-4 text-[#0284C7]" /> My Orders
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => navigate({ name: 'wishlist' })}>
                          <Heart className="mr-2 h-4 w-4 text-[#0284C7]" /> My Wishlist
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => navigate({ name: 'dashboard', tab: 'product-requests' })}>
                          <PackageSearch className="mr-2 h-4 w-4 text-[#0284C7]" /> My Product Requests
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setRequestProductOpen(true)}>
                          <PackageSearch className="mr-2 h-4 w-4 text-emerald-600" /> Request a Product
                        </DropdownMenuItem>
                      </>
                    )}
                    {user.role === 'RETAILER' && (
                      <DropdownMenuItem onClick={() => navigate({ name: 'dashboard' })}>
                        <Store className="mr-2 h-4 w-4 text-[#0284C7]" /> Seller Center
                      </DropdownMenuItem>
                    )}
                    {user.role === 'ORDER_MANAGER' && (
                      <DropdownMenuItem onClick={() => navigate({ name: 'dashboard' })}>
                        <Package className="mr-2 h-4 w-4 text-purple-600" /> Order Processing
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleLogout} className="text-red-600 focus:text-red-600">
                      <LogOut className="mr-2 h-4 w-4" /> Logout
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <button
                  type="button"
                  onClick={() => openAuth('login')}
                  className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full border border-slate-200 bg-slate-50 hover:bg-sky-50 hover:border-sky-300 transition cursor-pointer"
                >
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                    <User className="h-4 w-4" />
                  </div>
                  <div className="hidden md:flex flex-col text-left">
                    <span className="text-xs font-bold text-slate-900 leading-tight">Sign In</span>
                    <span className="text-[10px] font-medium text-slate-500 leading-tight">My Account</span>
                  </div>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Headless On-Demand Category Drawer (Opened via floating sidebar ⊞ button or catalog shortcut) */}
      <Sheet open={categoryDrawerOpen} onOpenChange={setCategoryDrawerOpen}>
        <SheetContent side="left" className="w-84 sm:w-96 p-0 flex flex-col z-50">
          <SheetHeader className="p-4 border-b border-gray-100 bg-sky-50/60 flex flex-row items-center justify-between">
            <div>
              <SheetTitle className="text-sm font-bold text-sky-950 flex items-center gap-2">
                <Menu className="h-4 w-4 text-sky-600" /> All Categories
              </SheetTitle>
              <p className="text-[11px] text-gray-500 font-normal mt-0.5">
                Explore departments &amp; subcategories
              </p>
            </div>
            {localCategories.length > 0 && (
              <span className="text-[11px] font-semibold text-sky-700 bg-sky-100/70 px-2 py-0.5 rounded-full">
                {localCategories.length} Departments
              </span>
            )}
          </SheetHeader>

          {/* Category Live Search Input */}
          <div className="p-2.5 border-b border-gray-100 bg-white">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
              <input
                type="text"
                value={catSearch}
                onChange={(e) => setCatSearch(e.target.value)}
                placeholder="Search categories &amp; subcategories..."
                className="w-full h-8 pl-8 pr-7 text-xs bg-slate-50/50 border border-sky-200 hover:border-sky-300 rounded-lg outline-none focus:border-[#0284C7] focus:bg-white transition placeholder:text-gray-400"
              />
              {catSearch && (
                <button
                  type="button"
                  onClick={() => setCatSearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5"
                  title="Clear search"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          <div className="p-2 flex-1 overflow-y-auto divide-y divide-gray-50">
            {loadingCategories && localCategories.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center text-gray-500">
                <Loader2 className="h-6 w-6 animate-spin text-sky-600 mb-2" />
                <p className="text-xs font-medium">Loading categories...</p>
              </div>
            ) : localCategories.length === 0 ? (
              <div className="text-center py-12 text-xs text-gray-400">
                No categories found
              </div>
            ) : filteredCategories.length === 0 ? (
              <div className="text-center py-12 text-xs text-gray-400 space-y-1">
                <p className="font-semibold text-gray-600">No matching categories</p>
                <p className="text-[11px]">No categories match &quot;{catSearch}&quot;</p>
              </div>
            ) : (
              filteredCategories.map((c) => {
                const hasChildren = Boolean(c.children && c.children.length > 0)
                const isExpanded = catSearch.trim() ? true : expandedCatIds.has(c.id)

                return (
                  <div key={c.id} className="py-1">
                    {/* Parent category row */}
                    <div
                      className={`flex items-center justify-between px-2.5 py-2 rounded-lg transition group ${
                        isExpanded ? 'bg-sky-50/70' : 'hover:bg-gray-50'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectCategory(c.id, c.name)}
                        className="flex items-center gap-3 text-xs font-semibold text-gray-800 hover:text-sky-600 truncate text-left flex-1"
                      >
                        <span className="text-lg shrink-0">
                          {c.icon ? CATEGORY_ICONS[c.icon] || c.icon || '🛍️' : '🛍️'}
                        </span>
                        <span className="truncate">{c.name}</span>
                      </button>

                      {/* Expand/collapse button for subcategories */}
                      {hasChildren ? (
                        <button
                          type="button"
                          onClick={(e) => toggleExpand(c.id, e)}
                          className="p-1 rounded-md text-gray-400 hover:text-sky-600 hover:bg-sky-100 transition flex items-center gap-1 shrink-0 ml-1"
                          title={isExpanded ? 'Collapse subcategories' : 'View subcategories'}
                          aria-label={`Toggle ${c.name} subcategories`}
                        >
                          <span className="text-[10px] bg-sky-100/60 text-sky-700 font-bold px-1.5 py-0.5 rounded-full font-mono">
                            {c.children.length}
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="h-3.5 w-3.5 text-sky-600" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5 text-gray-500" />
                          )}
                        </button>
                      ) : (
                        <ChevronRight className="h-3 w-3 text-gray-300 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                      )}
                    </div>

                    {/* Nested Child Categories */}
                    {hasChildren && isExpanded && (
                      <div className="ml-6 pl-3 border-l-2 border-sky-200 space-y-0.5 my-1 bg-sky-50/40 rounded-r-lg py-1.5 pr-2">
                        {/* Quick link: View All parent */}
                        <button
                          type="button"
                          onClick={() => handleSelectCategory(c.id, c.name)}
                          className="w-full text-left px-2 py-1.5 text-[11px] font-bold text-sky-700 hover:bg-sky-100/70 rounded flex items-center gap-1.5 transition"
                        >
                          <FolderTree className="h-3 w-3 text-sky-600" />
                          <span>All in {c.name}</span>
                        </button>

                        {/* Child categories */}
                        {c.children.map((child) => (
                          <button
                            key={child.id}
                            type="button"
                            onClick={() => handleSelectCategory(child.id, child.name)}
                            className="w-full text-left px-2 py-1.5 text-xs text-gray-700 hover:text-sky-700 hover:bg-white rounded transition flex items-center justify-between"
                          >
                            <span className="truncate flex items-center gap-2">
                              <span className="text-[10px] text-sky-400">└─</span>
                              <span className="text-sm shrink-0">
                                {child.icon ? CATEGORY_ICONS[child.icon] || child.icon || '📦' : '📦'}
                              </span>
                              <span className="truncate font-medium">{child.name}</span>
                            </span>
                            {child.children && child.children.length > 0 && (
                              <span className="text-[10px] text-gray-400 font-mono">
                                ({child.children.length})
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })
            )}
          </div>
        </SheetContent>
      </Sheet>

      <RequestProductModal
        open={requestProductOpen}
        onOpenChange={setRequestProductOpen}
      />
    </header>
  )
}
