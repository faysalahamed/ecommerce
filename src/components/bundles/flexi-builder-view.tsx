'use client'

import React, { useState, useEffect, useMemo } from 'react'
import {
  Sparkles,
  Search,
  SlidersHorizontal,
  Package,
  Layers,
  ShoppingBag,
  ArrowLeft,
  ChevronRight,
  Info,
  Gift,
  RefreshCw,
  CheckCircle2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  BundleConfig,
  BundleSubItem,
  FlexiCalculationState,
} from '@/types/bundle'
import { calculateFlexiState } from '@/lib/bundle-calculator'
import { DEFAULT_ATTAR_CONFIG } from '@/lib/bundle-defaults'
import { TierProgressBar } from '@/components/bundles/tier-progress-bar'
import { FlavorItemCard } from '@/components/bundles/flavor-item-card'
import { StickySummaryDock } from '@/components/bundles/sticky-summary-dock'
import { useStore } from '@/lib/store'
import { toast } from 'sonner'

interface FlexiBuilderViewProps {
  slug?: string
}

export function FlexiBuilderView({ slug = 'attar-flexiplan' }: FlexiBuilderViewProps) {
  const navigate = useStore((s) => s.navigate)
  const refreshCart = useStore((s) => s.refreshCart)

  const [config, setConfig] = useState<BundleConfig>(DEFAULT_ATTAR_CONFIG)
  const [products, setProducts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedBrand, setSelectedBrand] = useState('ALL')
  const [selectedItems, setSelectedItems] = useState<BundleSubItem[]>([])
  const [addingToCart, setAddingToCart] = useState(false)
  const [addedSuccessModal, setAddedSuccessModal] = useState(false)

  // Fetch campaign config + products
  useEffect(() => {
    async function loadData() {
      setLoading(true)
      try {
        const res = await fetch(`/api/bundles/${encodeURIComponent(slug)}`)
        const data = await res.json()
        if (data.ok && data.config) {
          setConfig(data.config)
          setProducts(data.products || [])
        } else {
          toast.error(data.error || 'Failed to load package builder')
        }
      } catch {
        toast.error('Network error loading package builder')
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [slug])

  // Real-time calculated state
  const calculationState: FlexiCalculationState = useMemo(() => {
    return calculateFlexiState(selectedItems, config)
  }, [selectedItems, config])

  // Extract brands for filtering
  const brands = useMemo(() => {
    const list = Array.from(new Set(products.map((p) => p.brand).filter(Boolean))) as string[]
    return ['ALL', ...list]
  }, [products])

  // Filtered products list
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchSearch =
        !searchQuery.trim() ||
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.brand && p.brand.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase()))

      const matchBrand = selectedBrand === 'ALL' || p.brand === selectedBrand

      return matchSearch && matchBrand
    })
  }, [products, searchQuery, selectedBrand])

  // Add Item to bundle
  const handleAddItem = (item: BundleSubItem) => {
    setSelectedItems((prev) => {
      const existingIndex = prev.findIndex(
        (i) => i.productId === item.productId && i.variantKey === item.variantKey
      )

      if (existingIndex > -1) {
        const updated = [...prev]
        const newQty = updated[existingIndex].quantity + (item.quantity || 1)
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: newQty,
          subtotal: newQty * updated[existingIndex].unitPrice,
        }
        return updated
      } else {
        return [...prev, item]
      }
    })
  }

  // Remove Item from bundle
  const handleRemoveItem = (productId: string, variantKey: string) => {
    setSelectedItems((prev) => {
      const existing = prev.find((i) => i.productId === productId && i.variantKey === variantKey)
      if (!existing) return prev

      if (existing.quantity > 1) {
        return prev.map((i) =>
          i.productId === productId && i.variantKey === variantKey
            ? { ...i, quantity: i.quantity - 1, subtotal: (i.quantity - 1) * i.unitPrice }
            : i
        )
      } else {
        return prev.filter((i) => !(i.productId === productId && i.variantKey === variantKey))
      }
    })
  }

  // Clear all items
  const handleClearAll = () => {
    setSelectedItems([])
  }

  // Add package to cart
  const handleAddToCart = async () => {
    if (!calculationState.isValid) {
      toast.error(calculationState.validationMessage || 'Please complete package selection')
      return
    }

    setAddingToCart(true)
    try {
      const packageName = `${config.title} (${calculationState.totalItems} ${config.unitPlural} • ${calculationState.totalVolume} ${config.unitName})`

      const payload = {
        isBundle: true,
        bundleConfigId: config.id,
        bundleName: packageName,
        bundlePrice: calculationState.finalPrice,
        bundleOriginalPrice: calculationState.subtotal,
        bundleDiscountPercent: calculationState.activeTier ? calculationState.activeTier.discountPercent : 0,
        bundleItems: selectedItems,
        quantity: 1,
      }

      const res = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()

      if (res.ok) {
        toast.success(`🎉 ${packageName} added to cart!`)
        await refreshCart()
        setAddedSuccessModal(true)
      } else {
        toast.error(data.error || 'Failed to add custom package to cart')
      }
    } catch {
      toast.error('Network error adding bundle to cart')
    } finally {
      setAddingToCart(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 text-center">
        <RefreshCw className="h-8 w-8 animate-spin text-sky-600 mb-3" />
        <h3 className="text-sm font-bold text-slate-800">Loading Flexiplan Package Builder...</h3>
        <p className="text-xs text-slate-400 mt-1">Preparing flavors, sizes, and discount tiers</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F1F5F9] pb-32">
      {/* Top Breadcrumb & Back */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 pb-2">
        <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
          <button
            type="button"
            onClick={() => navigate({ name: 'home' })}
            className="hover:text-sky-600 transition flex items-center gap-1"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Home
          </button>
          <ChevronRight className="h-3 w-3 text-slate-400" />
          <span>Flexi-Package Builder</span>
          <ChevronRight className="h-3 w-3 text-slate-400" />
          <span className="text-slate-800 font-bold">{config.title}</span>
        </div>
      </div>

      {/* Hero Header Banner */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3">
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-sky-900 via-indigo-900 to-slate-900 text-white p-6 sm:p-10 shadow-lg border border-sky-800/40">
          {config.bannerImage && (
            <div
              className="absolute inset-0 bg-cover bg-center opacity-25 mix-blend-overlay"
              style={{ backgroundImage: `url(${config.bannerImage})` }}
            />
          )}

          <div className="relative z-10 max-w-2xl space-y-2.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/20 border border-sky-400/30 text-sky-200 text-xs font-bold backdrop-blur-xs">
              <Sparkles className="h-3.5 w-3.5 text-sky-300" />
              <span>Grameenphone Flexiplan Inspired Package Builder</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white drop-shadow-xs">
              {config.title}
            </h1>

            {config.subtitle && (
              <p className="text-xs sm:text-sm text-sky-100/90 leading-relaxed max-w-xl">
                {config.subtitle}
              </p>
            )}

            {/* Quick Rule Badges */}
            <div className="pt-2 flex flex-wrap gap-2 text-xs font-semibold text-sky-200">
              <span className="bg-white/10 px-2.5 py-1 rounded-lg backdrop-blur-2xs border border-white/15">
                📦 Min {config.minItems} {config.unitPlural} Required
              </span>
              <span className="bg-white/10 px-2.5 py-1 rounded-lg backdrop-blur-2xs border border-white/15">
                🎯 {config.variants?.length || 3} Volume Sizes (3ml, 6ml, 9ml)
              </span>
              <span className="bg-emerald-500/20 text-emerald-300 px-2.5 py-1 rounded-lg border border-emerald-400/30">
                💎 Up to 15% Tiered Discount
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 space-y-5">
        {/* Animated Discount Progress Bar */}
        <TierProgressBar config={config} state={calculationState} />

        {/* Search & Filter Bar */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search fragrance flavors (e.g. Oud, Musk, Rose, Amber)..."
              className="w-full h-9 pl-9 pr-8 text-xs bg-slate-50 border border-sky-200 hover:border-sky-300 focus:border-sky-500 rounded-xl outline-none focus:bg-white transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600"
              >
                ×
              </button>
            )}
          </div>

          {/* Brand/Fragrance Filter Pills */}
          {brands.length > 2 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              <span className="text-[11px] font-bold text-slate-400 shrink-0 mr-1">Brand:</span>
              {brands.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setSelectedBrand(b)}
                  className={`text-xs font-bold px-3 py-1 rounded-lg border transition shrink-0 ${
                    selectedBrand === b
                      ? 'bg-sky-600 text-white border-sky-600 shadow-2xs'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-sky-300'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Flavors Grid */}
        <div>
          <div className="flex items-center justify-between mb-3 px-1">
            <h3 className="text-sm font-bold text-slate-800">
              Available Flavors & Fragrance Oils ({filteredProducts.length})
            </h3>
            <span className="text-xs text-slate-400 font-medium">
              Pick your desired sizes using the pill buttons
            </span>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-slate-200/90 shadow-2xs">
              <Package className="h-10 w-10 text-slate-300 mx-auto mb-2" />
              <h4 className="text-sm font-bold text-slate-700">No Fragrance Oils Found</h4>
              <p className="text-xs text-slate-400 mt-1">
                Try searching with different keywords like &quot;Oud&quot;, &quot;Musk&quot;, or &quot;Oil&quot;.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {filteredProducts.map((prod) => (
                <FlavorItemCard
                  key={prod.id}
                  product={prod}
                  config={config}
                  selectedItems={selectedItems}
                  onAddItem={handleAddItem}
                  onRemoveItem={handleRemoveItem}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Sticky Bottom GP Flexiplan Summary Dock */}
      <StickySummaryDock
        config={config}
        state={calculationState}
        selectedItems={selectedItems}
        onAddItem={handleAddItem}
        onRemoveItem={handleRemoveItem}
        onClearAll={handleClearAll}
        onAddToCart={handleAddToCart}
        addingToCart={addingToCart}
      />

      {/* Success Modal after adding bundle to cart */}
      {addedSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-sky-100 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-xs">
              <CheckCircle2 className="h-8 w-8 stroke-[2.5]" />
            </div>

            <div>
              <h3 className="text-lg font-black text-slate-900">Custom Package Added!</h3>
              <p className="text-xs text-slate-500 mt-1">
                Your custom package with {calculationState.totalItems} {config.unitPlural} (
                {calculationState.totalVolume} {config.unitName}) has been added to your shopping cart with{' '}
                {calculationState.activeTier ? `${calculationState.activeTier.discountPercent}% discount` : 'standard pricing'}.
              </p>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-left text-xs space-y-1">
              <div className="flex justify-between font-bold text-slate-800">
                <span>{config.title}</span>
                <span>৳{calculationState.finalPrice}</span>
              </div>
              {calculationState.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600 font-semibold text-[11px]">
                  <span>Tier Discount ({calculationState.activeTier?.discountPercent}%)</span>
                  <span>-৳{calculationState.discountAmount}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setAddedSuccessModal(false)
                  setSelectedItems([])
                }}
                className="text-xs font-semibold"
              >
                Build Another
              </Button>

              <Button
                type="button"
                onClick={() => {
                  setAddedSuccessModal(false)
                  navigate({ name: 'cart' })
                }}
                className="bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs"
              >
                Go to Cart
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

