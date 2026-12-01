'use client'

import { useState } from 'react'
import { useStore } from '@/lib/store'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Package,
  Search,
  CheckCircle2,
  Truck,
  Clock,
  MapPin,
  AlertCircle,
  Loader2,
  Calendar,
  X,
  CreditCard,
} from 'lucide-react'
import { formatBDT } from '@/lib/format'
import { BRAND } from '@/lib/brand'

export function TrackOrderModal() {
  const { trackOrderModalOpen, setTrackOrderModalOpen } = useStore()
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [trackedOrder, setTrackedOrder] = useState<any | null>(null)

  const handleTrack = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!query.trim()) return

    setLoading(true)
    setError(null)
    setTrackedOrder(null)

    try {
      const res = await fetch(`/api/orders/track?query=${encodeURIComponent(query.trim())}`)
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'No matching order found.')
      } else {
        setTrackedOrder(data.order)
      }
    } catch {
      setError('Unable to retrieve tracking information. Please check your network.')
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    setTrackOrderModalOpen(false)
    setError(null)
  }

  return (
    <Dialog open={trackOrderModalOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden rounded-2xl border-[#E2E8F0] shadow-2xl">
        {/* Header Banner */}
        <div className="bg-[#0284C7] text-white p-5 sm:p-6 relative">
          <button
            onClick={handleClose}
            className="absolute top-4 right-4 p-1 rounded-full bg-white/10 hover:bg-white/20 transition text-white"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
              <Truck className="h-5 w-5 text-sky-100" />
            </div>
            <div>
              <DialogTitle className="text-lg sm:text-xl font-black text-white tracking-tight">
                Track My Order
              </DialogTitle>
              <p className="text-xs text-sky-100 mt-0.5">
                Real-time nationwide tracking for all {BRAND.name} orders
              </p>
            </div>
          </div>

          {/* Search Box */}
          <form onSubmit={handleTrack} className="mt-4 flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Enter Order Number (e.g. DZ12345678) or Phone Number"
                className="pl-10 h-11 bg-white text-gray-900 placeholder:text-gray-400 border-0 rounded-xl text-xs sm:text-sm font-medium shadow-sm focus-visible:ring-2 focus-visible:ring-white"
              />
            </div>
            <Button
              type="submit"
              disabled={loading || !query.trim()}
              className="h-11 px-5 bg-sky-950 hover:bg-black text-white font-bold text-xs sm:text-sm rounded-xl shrink-0 transition"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> Tracking...
                </>
              ) : (
                'Track Package'
              )}
            </Button>
          </form>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 max-h-[75vh] overflow-y-auto space-y-6 bg-slate-50/50">
          {error && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Order Not Found</p>
                <p className="mt-0.5 text-red-600">{error}</p>
              </div>
            </div>
          )}

          {!trackedOrder && !error && !loading && (
            <div className="py-8 text-center text-slate-500 space-y-2">
              <div className="w-12 h-12 rounded-full bg-sky-50 text-[#0284C7] flex items-center justify-center mx-auto">
                <Package className="h-6 w-6" />
              </div>
              <p className="text-xs sm:text-sm font-bold text-slate-800">
                Have an order to check?
              </p>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Enter your Order Number from your confirmation SMS/Email or your registered mobile phone number above.
              </p>
            </div>
          )}

          {trackedOrder && (
            <div className="space-y-5">
              {/* Order Quick Summary Card */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Order Reference
                    </span>
                    <h3 className="text-base font-black text-slate-900 font-mono">
                      #{trackedOrder.orderNumber}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-sky-50 text-[#0284C7] border border-sky-200">
                      {trackedOrder.status}
                    </span>
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {trackedOrder.paymentStatus}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <span className="text-slate-400 flex items-center gap-1 text-[11px]">
                      <Calendar className="h-3 w-3" /> Placed On
                    </span>
                    <p className="font-semibold text-slate-800 mt-0.5">
                      {new Date(trackedOrder.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400 flex items-center gap-1 text-[11px]">
                      <Truck className="h-3 w-3 text-[#0284C7]" /> Est. Delivery
                    </span>
                    <p className="font-semibold text-[#0284C7] mt-0.5">
                      {trackedOrder.estimatedDelivery}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400 flex items-center gap-1 text-[11px]">
                      <CreditCard className="h-3 w-3" /> Total Amount
                    </span>
                    <p className="font-black text-slate-900 mt-0.5">
                      {formatBDT(trackedOrder.total)}
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 text-xs text-slate-600 flex items-start gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span className="truncate">
                    <strong className="text-slate-800">Destination:</strong> {trackedOrder.address}
                  </span>
                </div>
              </div>

              {/* Live Stepper Timeline */}
              <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Live Dispatch Progress
                </h4>

                <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                  {trackedOrder.timeline.map((step: any, idx: number) => {
                    const isCompleted = step.completed
                    const isActive = step.active

                    return (
                      <div key={idx} className="relative">
                        <span
                          className={`absolute -left-6 top-0.5 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                            isCompleted
                              ? 'bg-emerald-500 text-white shadow-xs'
                              : isActive
                              ? 'bg-[#0284C7] text-white ring-4 ring-sky-100'
                              : 'bg-slate-200 text-slate-500'
                          }`}
                        >
                          {isCompleted ? <CheckCircle2 className="h-3.5 w-3.5" /> : idx + 1}
                        </span>

                        <div className="ml-2">
                          <div className="flex items-center justify-between flex-wrap gap-1">
                            <span
                              className={`text-xs font-bold ${
                                isCompleted || isActive ? 'text-slate-900' : 'text-slate-400'
                              }`}
                            >
                              {step.stage}
                            </span>
                            <span className="text-[11px] text-slate-400 font-mono">
                              {step.time}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">{step.description}</p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Package Items List */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Items in this package ({trackedOrder.items.length})
                </h4>
                <div className="divide-y divide-slate-100">
                  {trackedOrder.items.map((it: any) => (
                    <div key={it.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-slate-100 overflow-hidden shrink-0">
                          {it.image ? (
                            <img src={it.image} alt={it.name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-400">
                              <Package className="h-5 w-5" />
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900 line-clamp-1">{it.name}</p>
                          <p className="text-slate-400 text-[11px]">Quantity: {it.quantity}</p>
                        </div>
                      </div>
                      <span className="font-bold text-slate-900 shrink-0">
                        {formatBDT(it.price * it.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

