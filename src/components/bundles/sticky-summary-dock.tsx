'use client'

import React, { useState } from 'react'
import {
  ShoppingBag,
  Sparkles,
  ChevronUp,
  ChevronDown,
  Trash2,
  Plus,
  Minus,
  Check,
  Package,
  Layers,
  ArrowRight,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BundleConfig, BundleSubItem, FlexiCalculationState } from '@/types/bundle'

interface StickySummaryDockProps {
  config: BundleConfig
  state: FlexiCalculationState
  selectedItems: BundleSubItem[]
  onAddItem: (item: BundleSubItem) => void
  onRemoveItem: (productId: string, variantKey: string) => void
  onClearAll: () => void
  onAddToCart: () => void
  addingToCart: boolean
}

export function StickySummaryDock({
  config,
  state,
  selectedItems,
  onAddItem,
  onRemoveItem,
  onClearAll,
  onAddToCart,
  addingToCart,
}: StickySummaryDockProps) {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const {
    totalItems,
    totalVolume,
    subtotal,
    activeTier,
    discountAmount,
    finalPrice,
    isValid,
    validationMessage,
  } = state

  return (
    <>
      {/* Slide-Up Breakdown Drawer (Overlay when opened) */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-2xs transition-opacity"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      {/* Drawer Content */}
      <div
        className={`fixed left-0 right-0 z-40 bg-white border-t border-slate-200/90 shadow-2xl transition-all duration-300 max-w-5xl mx-auto rounded-t-3xl overflow-hidden ${
          drawerOpen ? 'bottom-[76px] sm:bottom-[84px] max-h-[70vh]' : 'bottom-0 max-h-0 pointer-events-none'
        }`}
      >
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-2">
            <Package className="h-5 w-5 text-sky-600" />
            <h4 className="text-sm font-bold text-slate-900">
              Your Custom Box Items ({totalItems} {totalItems === 1 ? config.unitSingular : config.unitPlural})
            </h4>
          </div>

          <div className="flex items-center gap-2">
            {selectedItems.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                className="text-xs text-red-600 hover:text-red-700 font-semibold px-2.5 py-1 rounded-md hover:bg-red-50 transition"
              >
                Clear All
              </button>
            )}
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition"
            >
              <ChevronDown className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Selected Items List */}
        <div className="p-4 sm:p-5 overflow-y-auto max-h-[50vh] divide-y divide-slate-100">
          {selectedItems.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-400">
              No items added to your box yet. Select flavors and sizes from above.
            </div>
          ) : (
            selectedItems.map((item) => (
              <div
                key={`${item.productId}-${item.variantKey}`}
                className="py-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-11 h-11 object-cover rounded-xl border border-sky-100 bg-slate-50 shrink-0"
                  />
                  <div>
                    <h5 className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-1">{item.name}</h5>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                      <span className="bg-sky-50 text-sky-700 font-bold px-1.5 py-0.5 rounded border border-sky-100">
                        {item.variantLabel}
                      </span>
                      <span>৳{item.unitPrice} each</span>
                    </div>
                  </div>
                </div>

                {/* Subtotal & Stepper */}
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <div className="text-xs font-extrabold text-slate-900">
                      ৳{item.unitPrice * item.quantity}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {item.unitValue * item.quantity} {config.unitName} total
                    </div>
                  </div>

                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.productId, item.variantKey)}
                      className="w-6 h-6 rounded flex items-center justify-center text-slate-600 hover:bg-white transition"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-5 text-center text-xs font-bold text-slate-800">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => onAddItem({ ...item, quantity: 1 })}
                      className="w-6 h-6 rounded bg-white shadow-2xs flex items-center justify-center text-slate-900 hover:bg-sky-50 transition"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Main Sticky Bottom Summary Dock */}
      <div className="sticky bottom-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-8px_30px_rgba(0,0,0,0.12)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 sm:py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Left: Metrics & Live Pricing */}
          <div className="flex items-center justify-between sm:justify-start gap-4">
            {/* Box summary trigger button */}
            <button
              type="button"
              onClick={() => setDrawerOpen(!drawerOpen)}
              className="flex items-center gap-2.5 p-1.5 sm:p-2 rounded-xl hover:bg-slate-100/80 transition text-left cursor-pointer group"
              title="Click to view/edit custom box items"
            >
              <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-xs">
                <ShoppingBag className="h-5 w-5" />
                {totalItems > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-emerald-500 text-white text-[10px] font-black flex items-center justify-center ring-2 ring-white">
                    {totalItems}
                  </span>
                )}
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <span>
                    {totalItems} {totalItems === 1 ? config.unitSingular : config.unitPlural}
                  </span>
                  <span className="text-[10px] font-extrabold text-sky-700 bg-sky-50 px-1.5 py-0.2 rounded border border-sky-100">
                    {totalVolume} {config.unitName}
                  </span>
                  {drawerOpen ? (
                    <ChevronDown className="h-3.5 w-3.5 text-slate-400 group-hover:text-slate-600" />
                  ) : (
                    <ChevronUp className="h-3.5 w-3.5 text-slate-400 group-hover:text-slate-600" />
                  )}
                </div>
                <div className="text-[11px] text-slate-500 font-medium">
                  {drawerOpen ? 'Click to close breakdown' : 'Click to view breakdown'}
                </div>
              </div>
            </button>

            {/* Price Calculations */}
            <div className="text-right sm:text-left sm:pl-4 sm:border-l sm:border-slate-200">
              <div className="flex items-center gap-2 justify-end sm:justify-start">
                {discountAmount > 0 && (
                  <span className="text-xs text-slate-400 line-through">৳{subtotal}</span>
                )}
                <span className="text-base sm:text-xl font-black text-slate-900 tracking-tight">
                  ৳{finalPrice}
                </span>

                {discountAmount > 0 && activeTier && (
                  <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                    <Sparkles className="h-3 w-3 text-emerald-600" />
                    Save ৳{discountAmount} ({activeTier.discountPercent}%)
                  </span>
                )}
              </div>
              <div className="text-[10px] text-slate-400">Total payable for custom package</div>
            </div>
          </div>

          {/* Right: Validation Notice + CTA Button */}
          <div className="flex items-center gap-3 justify-end">
            {!isValid && validationMessage && (
              <span className="text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl hidden md:inline-flex items-center gap-1.5 animate-pulse">
                <span>⚠️</span>
                <span>{validationMessage}</span>
              </span>
            )}

            <Button
              type="button"
              onClick={onAddToCart}
              disabled={!isValid || addingToCart}
              className={`font-black text-xs sm:text-sm h-11 px-6 sm:px-8 rounded-xl shadow-md transition-all duration-200 flex items-center gap-2 ${
                isValid
                  ? 'bg-gradient-to-r from-sky-600 via-sky-700 to-indigo-700 hover:from-sky-700 hover:to-indigo-800 text-white shadow-sky-500/20 active:scale-98 cursor-pointer'
                  : 'bg-slate-200 text-slate-500 cursor-not-allowed opacity-75'
              }`}
            >
              {addingToCart ? (
                <span>Adding Package...</span>
              ) : isValid ? (
                <>
                  <span>Add Custom Box to Cart</span>
                  <ArrowRight className="h-4 w-4 stroke-[2.5]" />
                </>
              ) : (
                <span>Select {config.minItems - totalItems} More to Unlock</span>
              )}
            </Button>
          </div>
        </div>
      </div>
    </>
  )
}

