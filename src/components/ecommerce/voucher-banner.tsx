'use client'

import React, { useState, useEffect } from 'react'
import { Truck, Tag, Check, Copy, Sparkles, X, ChevronRight } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { formatBDT } from '@/lib/format'
import { copyToClipboard } from '@/lib/clipboard'

interface VoucherItem {
  id: string
  code: string
  discountType: 'PERCENTAGE' | 'FIXED' | string
  discountValue: number
  minOrderAmount: number
  maxDiscount?: number | null
  endDate?: string | null
}

interface VoucherBannerProps {
  className?: string
  productId?: string
}

export function VoucherBanner({ className = '', productId }: VoucherBannerProps) {
  const [modalOpen, setModalOpen] = useState(false)
  const [vouchers, setVouchers] = useState<VoucherItem[]>([])
  const [collectedCodes, setCollectedCodes] = useState<string[]>([])
  const [loading, setLoading] = useState(false)

  // Fetch available public vouchers
  useEffect(() => {
    fetch('/api/coupons?activeOnly=true')
      .then((r) => r.json())
      .then((data) => {
        if (data.coupons && Array.isArray(data.coupons)) {
          setVouchers(data.coupons)
        }
      })
      .catch(() => {})

    // Load previously collected vouchers
    if (typeof window !== 'undefined') {
      try {
        const saved = JSON.parse(localStorage.getItem('collected_voucher_list') || '[]')
        if (Array.isArray(saved)) setCollectedCodes(saved)
      } catch {}
    }
  }, [])

  const handleCollect = (voucher: VoucherItem) => {
    copyToClipboard(voucher.code)

    const updated = Array.from(new Set([...collectedCodes, voucher.code]))
    setCollectedCodes(updated)
    localStorage.setItem('collected_voucher_list', JSON.stringify(updated))
    localStorage.setItem('last_collected_voucher', voucher.code)

    toast.success(`🎉 Voucher '${voucher.code}' collected! It will automatically apply at checkout.`)
  }

  return (
    <>
      {/* Banner matching user's reference design */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => setModalOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            setModalOpen(true)
          }
        }}
        className={`w-full bg-[#006a4e] hover:bg-[#005a42] text-white px-3.5 py-2.5 rounded-xl flex items-center justify-between cursor-pointer select-none transition-all duration-200 shadow-sm active:scale-[0.99] group ${className}`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="bg-amber-400 text-slate-900 font-extrabold text-[11px] px-2.5 py-0.5 rounded-md tracking-wider uppercase shadow-xs shrink-0">
            VOUCHER
          </span>
          <span className="font-semibold text-xs sm:text-sm tracking-tight truncate">
            COLLECT VOUCHER &amp; Enjoy Free Delivery
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0 pl-2">
          <Truck className="h-4 w-4 sm:h-5 sm:w-5 text-amber-300 group-hover:scale-110 transition-transform" />
        </div>
      </div>

      {/* Interactive Voucher Collection Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md p-5 rounded-2xl bg-white shadow-xl">
          <DialogHeader className="pb-3 border-b">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-emerald-100 text-emerald-700">
                <Tag className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold text-gray-900">
                  Store Vouchers &amp; Promo Codes
                </DialogTitle>
                <DialogDescription className="text-xs text-gray-500">
                  Collect vouchers to unlock instant discounts and free shipping at checkout
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="py-2 space-y-3 max-h-[60vh] overflow-y-auto pr-1">
            {vouchers.length === 0 ? (
              <div className="text-center py-8 text-gray-400 text-xs">
                No active vouchers available right now. Please check back soon!
              </div>
            ) : (
              vouchers.map((v) => {
                const isCollected = collectedCodes.includes(v.code)
                return (
                  <div
                    key={v.id}
                    className="relative border border-dashed border-emerald-300 bg-emerald-50/50 rounded-xl p-3 flex items-center justify-between gap-3 hover:border-emerald-400 transition"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs bg-emerald-600 text-white px-2 py-0.5 rounded tracking-wide">
                          {v.code}
                        </span>
                        <span className="font-bold text-sm text-gray-900">
                          {v.discountType === 'PERCENTAGE'
                            ? `${v.discountValue}% OFF`
                            : `${formatBDT(v.discountValue)} OFF`}
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-600">
                        {v.minOrderAmount > 0
                          ? `Min. order ${formatBDT(v.minOrderAmount)}`
                          : 'No minimum purchase required'}
                        {v.maxDiscount ? ` (Cap: ${formatBDT(v.maxDiscount)})` : ''}
                      </p>
                      {v.endDate && (
                        <p className="text-[10px] text-gray-400">
                          Valid until {new Date(v.endDate).toLocaleDateString()}
                        </p>
                      )}
                    </div>

                    <Button
                      size="sm"
                      onClick={() => handleCollect(v)}
                      className={`h-8 px-3 text-xs font-bold shrink-0 transition ${
                        isCollected
                          ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 border border-emerald-300'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                      }`}
                    >
                      {isCollected ? (
                        <>
                          <Check className="h-3.5 w-3.5 mr-1 text-emerald-700" />
                          Collected
                        </>
                      ) : (
                        'Collect'
                      )}
                    </Button>
                  </div>
                )
              })
            )}
          </div>

          <div className="pt-2 border-t flex justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setModalOpen(false)}
              className="text-xs h-8"
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

