'use client'

import React, { useEffect, useState, useMemo } from 'react'
import {
  PackageSearch,
  CheckCircle2,
  XCircle,
  Clock,
  Truck,
  Sparkles,
  Search,
  ExternalLink,
  Trash2,
  Loader2,
  Plus,
  Phone,
  User as UserIcon,
  MessageSquare,
  Image as ImageIcon,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import { RequestProductModal } from '@/components/ecommerce/request-product-modal'

export interface ProductRequestItem {
  id: string
  userId?: string | null
  customerName: string
  customerPhone: string
  customerEmail?: string | null
  productName: string
  brand?: string | null
  category?: string | null
  quantity: number
  budgetPrice?: number | null
  referenceUrl?: string | null
  details: string
  images: string[]
  status: 'PENDING' | 'CONFIRMED' | 'SOURCING' | 'FULFILLED' | 'REJECTED' | string
  adminNote?: string | null
  confirmedBy?: string | null
  confirmedAt?: string | null
  createdAt: string
}

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  PENDING: { label: 'Pending Review', className: 'bg-amber-100 text-amber-800 border-amber-200' },
  CONFIRMED: { label: 'Purchase Confirmed', className: 'bg-sky-100 text-sky-800 border-sky-200' },
  SOURCING: { label: 'Sourcing / In Transit', className: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  FULFILLED: { label: 'Fulfilled / Added', className: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  REJECTED: { label: 'Rejected', className: 'bg-red-100 text-red-700 border-red-200' },
}

export function ProductRequestsPanel() {
  const [requests, setRequests] = useState<ProductRequestItem[]>([])
  const [canManage, setCanManage] = useState(false)
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<string>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({})
  const [previewImage, setPreviewImage] = useState<string | null>(null)
  const [requestModalOpen, setRequestModalOpen] = useState(false)

  const fetchRequests = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/product-requests')
      const data = await res.json()
      if (res.ok && data.ok) {
        setRequests(data.requests || [])
        setCanManage(Boolean(data.canManage))
        const notes: Record<string, string> = {}
        ;(data.requests || []).forEach((r: ProductRequestItem) => {
          notes[r.id] = r.adminNote || ''
        })
        setNoteDrafts(notes)
      } else {
        toast.error(data.error || 'Failed to load product requests')
      }
    } catch {
      toast.error('Network error loading product requests')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRequests()
  }, [])

  const counts = useMemo(() => {
    return {
      ALL: requests.length,
      PENDING: requests.filter((r) => r.status === 'PENDING').length,
      CONFIRMED: requests.filter((r) => r.status === 'CONFIRMED').length,
      SOURCING: requests.filter((r) => r.status === 'SOURCING').length,
      FULFILLED: requests.filter((r) => r.status === 'FULFILLED').length,
      REJECTED: requests.filter((r) => r.status === 'REJECTED').length,
    }
  }, [requests])

  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false
      if (!searchQuery.trim()) return true
      const q = searchQuery.toLowerCase()
      return (
        r.productName.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q) ||
        r.customerPhone.toLowerCase().includes(q) ||
        (r.brand || '').toLowerCase().includes(q)
      )
    })
  }, [requests, statusFilter, searchQuery])

  const handleStatusUpdate = async (
    id: string,
    newStatus: 'CONFIRMED' | 'SOURCING' | 'FULFILLED' | 'REJECTED'
  ) => {
    setUpdatingId(id)
    try {
      const res = await fetch('/api/product-requests', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          status: newStatus,
          adminNote: noteDrafts[id] ?? '',
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Update failed')
      }
      setRequests((prev) => prev.map((r) => (r.id === id ? data.request : r)))
      toast.success(
        newStatus === 'CONFIRMED'
          ? 'Purchase request confirmed!'
          : `Request marked as ${newStatus}`
      )
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to update request')
    } finally {
      setUpdatingId(null)
    }
  }

  const handleSaveNote = async (id: string) => {
    setUpdatingId(id)
    try {
      const res = await fetch('/api/product-requests', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          adminNote: noteDrafts[id] ?? '',
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to save note')
      setRequests((prev) => prev.map((r) => (r.id === id ? data.request : r)))
      toast.success('Admin note saved')
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save note')
    } finally {
      setUpdatingId(null)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to remove this product request?')) return
    setUpdatingId(id)
    try {
      const res = await fetch(`/api/product-requests?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Delete failed')
      setRequests((prev) => prev.filter((r) => r.id !== id))
      toast.success('Product request removed')
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete')
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <Card className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
              <PackageSearch className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {canManage ? 'Customer Product & Purchase Requests' : 'My Product Requests'}
              </h2>
              <p className="text-xs text-slate-500">
                {canManage
                  ? 'Review unavailable product requests with customer photos and confirm purchase requests.'
                  : 'Track the products you requested and see when Admin confirms your purchase request.'}
              </p>
            </div>
          </div>

          <Button
            size="sm"
            onClick={() => setRequestModalOpen(true)}
            className="bg-sky-600 hover:bg-sky-700 text-white text-xs gap-1.5 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Request New Product
          </Button>
        </div>

        {/* Status Pills + Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mt-4 pt-3 border-t border-slate-100">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(['ALL', 'PENDING', 'CONFIRMED', 'SOURCING', 'FULFILLED', 'REJECTED'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                  statusFilter === st
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {st === 'ALL' ? 'All' : STATUS_BADGE[st]?.label || st} ({counts[st]})
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search product, customer, phone..."
              className="pl-8 h-8 text-xs"
            />
          </div>
        </div>
      </Card>

      {/* Request List */}
      {loading ? (
        <Card className="p-10 text-center text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin mx-auto text-sky-600 mb-2" />
          <p className="text-xs">Loading product requests...</p>
        </Card>
      ) : filteredRequests.length === 0 ? (
        <Card className="p-10 text-center space-y-3 bg-white border border-slate-200/80 rounded-2xl">
          <PackageSearch className="w-10 h-10 text-slate-300 mx-auto" />
          <div>
            <p className="text-sm font-semibold text-slate-800">No product requests found</p>
            <p className="text-xs text-slate-500 mt-0.5">
              {canManage
                ? 'When customers request unavailable products, they will appear here for confirmation.'
                : 'Looking for something not listed in our shop? Click "Request New Product" above!'}
            </p>
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredRequests.map((req) => {
            const badge = STATUS_BADGE[req.status] || STATUS_BADGE.PENDING
            const isUpdating = updatingId === req.id
            return (
              <Card
                key={req.id}
                className="p-4 sm:p-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-3"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  {/* Left: Pictures + Product Details */}
                  <div className="flex flex-col sm:flex-row gap-4 flex-1 min-w-0">
                    {/* Uploaded Pictures */}
                    <div className="shrink-0">
                      {req.images.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5 max-w-[180px]">
                          {req.images.map((img, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => setPreviewImage(img)}
                              className="w-20 h-20 rounded-xl border border-slate-200 overflow-hidden bg-slate-50 hover:ring-2 hover:ring-sky-500 transition cursor-zoom-in"
                            >
                              <img
                                src={img}
                                alt={req.productName}
                                className="w-full h-full object-cover"
                              />
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="w-20 h-20 rounded-xl border border-dashed border-slate-200 bg-slate-50 flex flex-col items-center justify-center text-slate-400">
                          <ImageIcon className="w-5 h-5 mb-0.5" />
                          <span className="text-[10px]">No photo</span>
                        </div>
                      )}
                    </div>

                    {/* Details */}
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-slate-900">{req.productName}</h3>
                        <Badge className={`text-[10px] font-semibold border ${badge.className}`}>
                          {badge.label}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600">
                        {req.brand && (
                          <span>
                            Brand: <strong className="text-slate-800">{req.brand}</strong>
                          </span>
                        )}
                        {req.category && (
                          <span>
                            Category: <strong className="text-slate-800">{req.category}</strong>
                          </span>
                        )}
                        <span>
                          Qty: <strong className="text-slate-800">{req.quantity}</strong>
                        </span>
                        {req.budgetPrice != null && (
                          <span>
                            Target Budget:{' '}
                            <strong className="text-sky-700">৳{req.budgetPrice.toLocaleString()}</strong>
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-700 bg-slate-50 border border-slate-100 rounded-lg p-2.5 leading-relaxed whitespace-pre-line">
                        {req.details}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 pt-0.5">
                        <span className="inline-flex items-center gap-1">
                          <UserIcon className="w-3 h-3 text-slate-400" />
                          {req.customerName}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3 h-3 text-slate-400" />
                          {req.customerPhone}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {new Date(req.createdAt).toLocaleString()}
                        </span>
                        {req.referenceUrl && (
                          <a
                            href={req.referenceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-sky-600 hover:underline font-medium"
                          >
                            Reference Link <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>

                      {req.confirmedBy && (
                        <p className="text-[11px] text-sky-700 font-medium">
                          Confirmed by {req.confirmedBy}
                          {req.confirmedAt ? ` on ${new Date(req.confirmedAt).toLocaleString()}` : ''}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right: Admin Actions or Customer Note View */}
                  <div className="lg:w-72 shrink-0 space-y-2.5 border-t lg:border-t-0 lg:border-l border-slate-100 pt-3 lg:pt-0 lg:pl-4">
                    {canManage ? (
                      <>
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                            <MessageSquare className="w-3 h-3" /> Admin Note / Sourcing Update
                          </label>
                          <Textarea
                            value={noteDrafts[req.id] ?? ''}
                            onChange={(e) =>
                              setNoteDrafts((prev) => ({ ...prev, [req.id]: e.target.value }))
                            }
                            placeholder="Write price quote, ETA, or note for customer..."
                            rows={2}
                            className="text-xs resize-none"
                          />
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {req.status === 'PENDING' && (
                            <Button
                              size="sm"
                              disabled={isUpdating}
                              onClick={() => handleStatusUpdate(req.id, 'CONFIRMED')}
                              className="bg-sky-600 hover:bg-sky-700 text-white text-xs h-8 gap-1 flex-1"
                            >
                              {isUpdating ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              )}
                              Confirm Purchase Request
                            </Button>
                          )}

                          {req.status === 'CONFIRMED' && (
                            <Button
                              size="sm"
                              disabled={isUpdating}
                              onClick={() => handleStatusUpdate(req.id, 'SOURCING')}
                              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs h-8 gap-1 flex-1"
                            >
                              <Truck className="w-3.5 h-3.5" />
                              Mark Sourcing
                            </Button>
                          )}

                          {(req.status === 'CONFIRMED' || req.status === 'SOURCING') && (
                            <Button
                              size="sm"
                              disabled={isUpdating}
                              onClick={() => handleStatusUpdate(req.id, 'FULFILLED')}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-8 gap-1 flex-1"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              Mark Fulfilled
                            </Button>
                          )}

                          {(req.status === 'PENDING' || req.status === 'CONFIRMED' || req.status === 'SOURCING') && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isUpdating}
                              onClick={() => handleStatusUpdate(req.id, 'REJECTED')}
                              className="border-red-200 text-red-600 hover:bg-red-50 text-xs h-8 gap-1"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Reject
                            </Button>
                          )}

                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isUpdating}
                            onClick={() => handleSaveNote(req.id)}
                            className="text-xs h-8"
                          >
                            Save Note
                          </Button>

                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={isUpdating}
                            onClick={() => handleDelete(req.id)}
                            className="text-red-500 hover:text-red-700 hover:bg-red-50 h-8 px-2"
                            title="Delete request"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </>
                    ) : (
                      <div className="space-y-2">
                        {req.adminNote ? (
                          <div className="bg-sky-50 border border-sky-100 rounded-lg p-2.5">
                            <p className="text-[10px] font-bold text-sky-800 uppercase mb-0.5">
                              Admin Update
                            </p>
                            <p className="text-xs text-sky-950">{req.adminNote}</p>
                          </div>
                        ) : (
                          <p className="text-[11px] text-slate-400 italic">
                            Waiting for admin review &amp; confirmation...
                          </p>
                        )}
                        {req.status === 'PENDING' && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isUpdating}
                            onClick={() => handleDelete(req.id)}
                            className="text-xs text-red-600 border-red-200 hover:bg-red-50 h-7 w-full gap-1"
                          >
                            <Trash2 className="w-3 h-3" />
                            Cancel Request
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* Image Preview Lightbox */}
      <Dialog open={Boolean(previewImage)} onOpenChange={() => setPreviewImage(null)}>
        <DialogContent className="sm:max-w-[650px]">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold">Product Reference Picture</DialogTitle>
          </DialogHeader>
          {previewImage && (
            <div className="rounded-xl overflow-hidden bg-slate-100 max-h-[70vh] flex items-center justify-center">
              <img src={previewImage} alt="Product reference" className="max-w-full max-h-[68vh] object-contain" />
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Request New Product Modal */}
      <RequestProductModal
        open={requestModalOpen}
        onOpenChange={setRequestModalOpen}
        onSubmitted={fetchRequests}
      />
    </div>
  )
}
