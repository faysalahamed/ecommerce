'use client'

import React, { useState } from 'react'
import { Plus, Minus, Check, Sparkles } from 'lucide-react'
import { BundleConfig, BundleSubItem, BundleVariantOption } from '@/types/bundle'
import { getVariantUnitPrice } from '@/lib/bundle-calculator'
import { getProductPlaceholderSvg } from '@/lib/product-fallback-image'

interface FlavorItemCardProps {
  product: {
    id: string
    name: string
    slug: string
    price: number
    comparePrice?: number | null
    images: string[]
    brand?: string | null
    description?: string | null
    stock?: number
  }
  config: BundleConfig
  selectedItems: BundleSubItem[]
  onAddItem: (item: BundleSubItem) => void
  onRemoveItem: (productId: string, variantKey: string) => void
}

export function FlavorItemCard({
  product,
  config,
  selectedItems,
  onAddItem,
  onRemoveItem,
}: FlavorItemCardProps) {
  const variants = config.variants || []
  const defaultVar = variants.find((v) => v.isDefault) || variants[0]

  // Active pill selection for this card
  const [activeVariantKey, setActiveVariantKey] = useState<string>(defaultVar?.key || '')
  const [imgSrc, setImgSrc] = useState<string>(
    product.images?.[0] || getProductPlaceholderSvg(product.name)
  )

  const activeVariant = variants.find((v) => v.key === activeVariantKey) || defaultVar
  const unitPrice = activeVariant ? getVariantUnitPrice(product.price, activeVariant) : product.price

  // Find quantity for currently active variant
  const currentSelection = selectedItems.find(
    (i) => i.productId === product.id && i.variantKey === activeVariantKey
  )
  const currentQuantity = currentSelection?.quantity || 0

  // Total quantity across all variants for this product
  const allSelectionsForProduct = selectedItems.filter((i) => i.productId === product.id)
  const totalCountForProduct = allSelectionsForProduct.reduce((acc, cur) => acc + cur.quantity, 0)

  const handleIncrement = () => {
    if (!activeVariant) return
    onAddItem({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      image: imgSrc,
      variantKey: activeVariant.key,
      variantLabel: activeVariant.label,
      unitValue: activeVariant.unitValue,
      quantity: 1,
      unitPrice,
      subtotal: unitPrice,
    })
  }

  const handleDecrement = () => {
    if (!activeVariant || currentQuantity <= 0) return
    onRemoveItem(product.id, activeVariant.key)
  }

  return (
    <div
      className={`bg-white rounded-2xl border transition-all duration-200 overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md ${
        totalCountForProduct > 0
          ? 'border-sky-500 ring-2 ring-sky-500/20'
          : 'border-slate-200/90 hover:border-sky-300'
      }`}
    >
      <div>
        {/* Top Product Image */}
        <div className="relative aspect-square w-full bg-slate-50 border-b border-slate-100 overflow-hidden group">
          <img
            src={imgSrc}
            alt={product.name}
            onError={() => setImgSrc(getProductPlaceholderSvg(product.name))}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />

          {/* Brand Tag */}
          {product.brand && (
            <span className="absolute top-2.5 left-2.5 text-[10px] font-bold uppercase tracking-wider bg-white/90 backdrop-blur-xs text-slate-700 px-2 py-0.5 rounded-md shadow-2xs border border-slate-200/60">
              {product.brand}
            </span>
          )}

          {/* Active selection badge on top-right */}
          {totalCountForProduct > 0 && (
            <span className="absolute top-2.5 right-2.5 bg-sky-600 text-white text-xs font-bold px-2 py-0.5 rounded-full shadow-xs flex items-center gap-1 animate-in zoom-in-75">
              <Check className="h-3 w-3 stroke-[3]" />
              {totalCountForProduct} in box
            </span>
          )}
        </div>

        {/* Content Area */}
        <div className="p-4 space-y-3">
          <div>
            <h4 className="text-sm font-bold text-slate-900 line-clamp-1" title={product.name}>
              {product.name}
            </h4>
            {product.description && (
              <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5" title={product.description}>
                {product.description}
              </p>
            )}
          </div>

          {/* GP Flexiplan Style Interactive Size Pills */}
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-[11px] text-slate-500 font-semibold">
              <span>Select {config.unitSingular} Size:</span>
              <span className="text-sky-700 font-bold">
                ৳{unitPrice} / {activeVariant?.label || config.unitSingular}
              </span>
            </div>

            {/* Pills Button Group */}
            <div className="grid grid-cols-3 gap-1.5">
              {variants.map((v) => {
                const isSelected = activeVariantKey === v.key
                const countOfThisSize = selectedItems.find(
                  (i) => i.productId === product.id && i.variantKey === v.key
                )?.quantity || 0

                return (
                  <button
                    key={v.key}
                    type="button"
                    onClick={() => setActiveVariantKey(v.key)}
                    className={`relative py-1.5 px-2 text-center rounded-xl border text-xs font-bold transition-all cursor-pointer flex flex-col items-center justify-center ${
                      isSelected
                        ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-sky-300 hover:bg-sky-50/50'
                    }`}
                  >
                    <span className="leading-tight">{v.key}</span>

                    {/* Mini Badge or Selected indicator */}
                    {countOfThisSize > 0 && (
                      <span
                        className={`text-[9px] px-1 rounded-full font-extrabold mt-0.5 ${
                          isSelected ? 'bg-white text-sky-800' : 'bg-sky-600 text-white'
                        }`}
                      >
                        {countOfThisSize}x
                      </span>
                    )}

                    {countOfThisSize === 0 && v.badge && (
                      <span
                        className={`text-[8px] font-semibold mt-0.5 line-clamp-1 ${
                          isSelected ? 'text-sky-100' : 'text-slate-400'
                        }`}
                      >
                        {v.badge}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Card Footer: Quantity Stepper & Price Calculation */}
      <div className="p-4 pt-0">
        <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between gap-2">
          <div>
            <div className="text-[10px] text-slate-400 font-medium">
              {activeVariant?.label || 'Selected'}:
            </div>
            <div className="text-sm font-extrabold text-slate-900">
              ৳{unitPrice}
            </div>
          </div>

          {/* Stepper (+ / -) */}
          <div className="flex items-center gap-1.5 bg-white p-1 rounded-lg border border-sky-200 shadow-2xs">
            <button
              type="button"
              onClick={handleDecrement}
              disabled={currentQuantity <= 0}
              className="w-7 h-7 rounded-md flex items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition"
              title="Remove 1 bottle"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>

            <span className="w-6 text-center text-xs font-bold text-slate-900 select-none">
              {currentQuantity}
            </span>

            <button
              type="button"
              onClick={handleIncrement}
              className="w-7 h-7 rounded-md bg-sky-600 text-white flex items-center justify-center hover:bg-sky-700 active:scale-95 transition shadow-2xs"
              title="Add 1 bottle"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Breakdown of sizes already in box for this flavor */}
        {allSelectionsForProduct.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1 items-center text-[10px] text-slate-500 font-medium">
            <span className="text-slate-400">Box contains:</span>
            {allSelectionsForProduct.map((sel) => (
              <span
                key={sel.variantKey}
                className="bg-sky-50 text-sky-800 font-bold px-1.5 py-0.5 rounded border border-sky-100"
              >
                {sel.quantity}× {sel.variantKey}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

