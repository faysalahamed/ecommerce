'use client'

import { useEffect, useState } from 'react'
import { useStore, type CartItemFE } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Trash2, Minus, Plus, ShoppingBag, ChevronLeft, Package, Sparkles, ChevronDown, ChevronUp } from 'lucide-react'
import { formatBDT } from '@/lib/format'
import { getProductPlaceholderSvg } from '@/lib/product-fallback-image'
import { toast } from 'sonner'
import { motion, AnimatePresence } from 'framer-motion'

export function CartView() {
  const navigate = useStore((s) => s.navigate)
  const goBack = useStore((s) => s.goBack)
  const refreshCart = useStore((s) => s.refreshCart)
  const cartItems = useStore((s) => s.cartItems)
  const [items, setItems] = useState<CartItemFE[]>(cartItems)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    refreshCart().then(() => setLoading(false))
  }, [refreshCart])

  useEffect(() => {
    setItems(cartItems)
  }, [cartItems])

  const updateQty = async (itemId: string, qty: number) => {
    if (qty < 0) return
    setItems((prev) => prev.map((i) => (i.id === itemId ? { ...i, quantity: qty } : i)))
    try {
      const res = await fetch('/api/cart', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId, quantity: qty }),
      })
      if (res.ok) {
        await refreshCart()
        if (qty === 0) toast.success('Item removed')
      }
    } catch {
      toast.error('Failed to update')
    }
  }

  const removeItem = async (itemId: string) => {
    setItems((prev) => prev.filter((i) => i.id !== itemId))
    try {
      await fetch(`/api/cart?itemId=${itemId}`, { method: 'DELETE' })
      await refreshCart()
      toast.success('Item removed')
    } catch {
      toast.error('Failed to remove')
    }
  }

  const subtotal = items.reduce(
    (s, i) => s + (i.isBundle ? (i.bundlePrice || 0) : (i.product?.price || 0)) * i.quantity,
    0
  )
  const shipping = subtotal >= 1000 || subtotal === 0 ? 0 : 60
  const total = subtotal + shipping

  if (loading) {
    return (
      <div className="max-w-[1188px] mx-auto px-3.5 sm:px-6 py-6 space-y-4 animate-pulse">
        <Skeleton className="h-10 w-1/3 rounded-lg" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2 space-y-3">
            <Skeleton className="h-28 rounded-xl" />
            <Skeleton className="h-28 rounded-xl" />
          </div>
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="max-w-[1188px] mx-auto px-3.5 sm:px-6 py-16 text-center"
      >
        <motion.div
          animate={{ y: [0, -8, 0] }}
          transition={{ repeat: Infinity, duration: 2.8, ease: 'easeInOut' }}
          className="inline-block"
        >
          <div className="w-20 h-20 rounded-full bg-sky-100 flex items-center justify-center mx-auto mb-4 shadow-xs">
            <ShoppingBag className="h-10 w-10 text-sky-600" />
          </div>
        </motion.div>
        <h2 className="text-xl sm:text-2xl font-black text-slate-900 mb-2">Your Cart is Empty</h2>
        <p className="text-slate-500 text-sm mb-6">Explore our curated collections and start adding items to your bag!</p>
        <Button
          onClick={() => navigate({ name: 'home' })}
          className="bg-sky-600 hover:bg-sky-700 text-white font-bold h-11 px-6 rounded-xl shadow-md hover:shadow-lg transition-all active:scale-95"
        >
          Continue Shopping
        </Button>
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
      className="max-w-[1188px] mx-auto px-3.5 sm:px-6 py-6 space-y-4"
    >
      <button
        onClick={goBack}
        className="flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-sky-600 transition-colors"
      >
        <ChevronLeft className="h-4 w-4" /> Continue Shopping
      </button>

      <div className="flex items-baseline justify-between border-b border-slate-200/80 pb-3">
        <h1 className="text-xl sm:text-2xl font-black text-slate-900">
          Shopping Cart <span className="text-sky-600 text-lg font-bold">({items.length} items)</span>
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Items */}
        <div className="md:col-span-2 space-y-3">
          <AnimatePresence mode="popLayout">
            {items.map((item) => {
              if (item.isBundle) {
                const subItems: any[] = Array.isArray(item.bundleItems) ? item.bundleItems : []
                const firstImage = subItems[0]?.image || 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=400&q=80'
                const unitPrice = item.bundlePrice || 0
                const originalPrice = item.bundleOriginalPrice || unitPrice
                const hasDiscount = originalPrice > unitPrice

                return (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, height: 0, marginBottom: 0, overflow: 'hidden' }}
                    transition={{ duration: 0.25, ease: 'easeOut' }}
                  >
                    <Card className="p-4 border border-sky-200/90 bg-sky-50/15 space-y-3 shadow-xs rounded-xl hover:shadow-md transition-shadow">
                      <div className="flex gap-3 items-start">
                        <img
                          src={firstImage}
                          alt={item.bundleName || 'Custom Package'}
                          className="w-20 h-20 sm:w-24 sm:h-24 object-cover rounded-xl shrink-0 border border-sky-100 bg-white"
                        />
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 border border-sky-200">
                              <Package className="h-3 w-3" />
                              Custom Package
                            </span>
                            {hasDiscount && (
                              <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800">
                                Save {Math.round(((originalPrice - unitPrice) / originalPrice) * 100)}%
                              </span>
                            )}
                          </div>

                          <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                            {item.bundleName || 'Custom Multi-Item Package'}
                          </h3>

                          <div className="flex items-baseline gap-2 pt-0.5">
                            {hasDiscount && (
                              <span className="text-xs text-slate-400 line-through">
                                {formatBDT(originalPrice)}
                              </span>
                            )}
                            <span className="text-sky-700 font-black text-base sm:text-lg">
                              {formatBDT(unitPrice)}
                            </span>
                            <span className="text-[11px] text-slate-400">/ package</span>
                          </div>
                        </div>
                      </div>

                      {/* Sub-Items Itemized Breakdown List */}
                      {subItems.length > 0 && (
                        <div className="bg-white rounded-xl p-3 border border-sky-100/80 space-y-2">
                          <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 flex items-center justify-between">
                            <span>Included Flavors &amp; Sizes ({subItems.length} selections)</span>
                            <span className="text-sky-700 font-bold">Package Breakdown</span>
                          </div>

                          <div className="divide-y divide-slate-100">
                            {subItems.map((sub, idx) => (
                              <div key={idx} className="py-1.5 flex items-center justify-between text-xs">
                                <div className="flex items-center gap-2 min-w-0">
                                  <img
                                    src={sub.image || firstImage}
                                    alt={sub.name}
                                    className="w-7 h-7 object-cover rounded-md border shrink-0 bg-slate-50"
                                  />
                                  <span className="font-semibold text-slate-800 truncate">{sub.name}</span>
                                  <span className="bg-sky-50 text-sky-800 text-[10px] font-extrabold px-1.5 py-0.2 rounded border border-sky-100 shrink-0">
                                    {sub.variantLabel}
                                  </span>
                                </div>

                                <div className="text-slate-600 font-medium shrink-0 pl-2">
                                  {sub.quantity} × ৳{sub.unitPrice} = <strong className="text-slate-900">৳{sub.subtotal}</strong>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Package Quantity Stepper & Remove */}
                      <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                        <div className="flex items-center border border-sky-200 rounded-lg bg-white p-0.5 shadow-2xs">
                          <button
                            onClick={() => updateQty(item.id, item.quantity - 1)}
                            className="px-2 py-1 hover:bg-slate-50 rounded text-slate-700 active:scale-90 transition-transform cursor-pointer"
                            aria-label="decrease"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="px-3 text-xs font-bold min-w-10 text-center select-none">
                            {item.quantity} box{item.quantity > 1 ? 'es' : ''}
                          </span>
                          <button
                            onClick={() => updateQty(item.id, item.quantity + 1)}
                            className="px-2 py-1 hover:bg-slate-50 rounded text-slate-700 active:scale-90 transition-transform cursor-pointer"
                            aria-label="increase"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeItem(item.id)}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50 text-xs h-8 rounded-lg active:scale-95 transition-transform"
                        >
                          <Trash2 className="h-3.5 w-3.5 mr-1" />
                          Remove Box
                        </Button>
                      </div>
                    </Card>
                  </motion.div>
                )
              }

              // Regular Product Card
              return (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, height: 0, marginBottom: 0, overflow: 'hidden' }}
                  transition={{ duration: 0.25, ease: 'easeOut' }}
                >
                  <Card className="p-3.5 flex gap-3.5 rounded-xl border border-slate-200/90 hover:shadow-md transition-shadow bg-white">
                    <img
                      src={item.product?.images?.[0] || ''}
                      alt={item.product?.name || 'Product'}
                      onError={(e) => {
                        e.currentTarget.onerror = null
                        e.currentTarget.src = getProductPlaceholderSvg(item.product?.name || 'Product')
                      }}
                      className="w-20 h-20 sm:w-24 sm:h-24 object-cover rounded-xl shrink-0 cursor-pointer bg-slate-100 hover:opacity-90 transition-opacity border border-slate-100"
                      onClick={() => item.productId && navigate({ name: 'product', productId: item.productId })}
                    />
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <h3
                          className="text-sm font-semibold line-clamp-2 cursor-pointer hover:text-sky-600 transition-colors"
                          onClick={() => item.productId && navigate({ name: 'product', productId: item.productId })}
                        >
                          {item.product?.name}
                        </h3>
                        <p className="text-sky-600 font-black text-base mt-1">{formatBDT(item.product?.price || 0)}</p>
                      </div>

                      <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100">
                        <div className="flex items-center border border-slate-200 rounded-lg p-0.5 bg-slate-50/50">
                          <button
                            onClick={() => updateQty(item.id, item.quantity - 1)}
                            className="px-2 py-1 hover:bg-white rounded text-slate-700 active:scale-90 transition-transform cursor-pointer"
                            aria-label="decrease"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="px-3 text-xs font-bold min-w-8 text-center">{item.quantity}</span>
                          <button
                            onClick={() => updateQty(item.id, item.quantity + 1)}
                            className="px-2 py-1 hover:bg-white rounded text-slate-700 active:scale-90 transition-transform cursor-pointer"
                            aria-label="increase"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeItem(item.id)}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50 text-xs h-8 rounded-lg active:scale-95 transition-transform"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>

        {/* Summary */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.08, ease: 'easeOut' }}
        >
          <Card className="p-5 sticky top-32 rounded-2xl border border-slate-200/90 shadow-sm bg-white">
            <h2 className="font-extrabold text-slate-900 text-base mb-4 pb-2 border-b border-slate-100">
              Order Summary
            </h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between text-slate-600 font-medium">
                <span>Subtotal</span>
                <span className="text-slate-900 font-bold">{formatBDT(subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600 font-medium">
                <span>Estimated Delivery</span>
                <span className={shipping === 0 ? 'text-emerald-600 font-bold' : 'text-slate-900 font-bold'}>
                  {shipping === 0 ? 'FREE' : formatBDT(shipping)}
                </span>
              </div>
              {subtotal > 0 && subtotal < 1000 && (
                <div className="text-xs text-sky-700 bg-sky-50 border border-sky-100 p-2.5 rounded-xl font-medium">
                  Add <strong className="font-black text-sky-800">{formatBDT(1000 - subtotal)}</strong> more for free shipping!
                </div>
              )}
              <div className="border-t border-slate-100 pt-3 flex justify-between items-baseline font-black text-lg">
                <span className="text-slate-900">Total</span>
                <span className="text-sky-600 font-black text-xl">{formatBDT(total)}</span>
              </div>
            </div>
            <Button
              onClick={() => navigate({ name: 'checkout' })}
              className="w-full mt-5 bg-sky-600 hover:bg-sky-700 text-white font-extrabold h-11 rounded-xl shadow-md hover:shadow-lg transition-all active:scale-[0.98] cursor-pointer"
            >
              Proceed to Checkout
            </Button>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  )
}
