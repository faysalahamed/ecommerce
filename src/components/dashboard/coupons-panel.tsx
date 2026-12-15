'use client'

import React, { useState, useEffect } from 'react'
import {
  Tag,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  Trash2,
  Edit,
  Clock,
  Percent,
  DollarSign,
  Users,
  Sparkles,
  Loader2,
  Calendar,
  AlertCircle,
  Copy,
  Layers,
  ShieldCheck,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { copyToClipboard } from '@/lib/clipboard'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatBDT } from '@/lib/format'
import { toast } from 'sonner'
import { useStore } from '@/lib/store'

interface CategoryItem {
  id: string
  name: string
  slug?: string
}

interface AffiliateUser {
  id: string
  name: string
  email?: string | null
  phone?: string | null
  affiliateCode?: string | null
  affiliateCommissionRate?: number | null
  storeName?: string | null
}

interface CouponData {
  id: string
  code: string
  discountType: 'PERCENTAGE' | 'FIXED'
  discountValue: number
  minOrderAmount: number
  maxDiscount?: number | null
  startDate?: string | null
  endDate?: string | null
  usageLimit?: number | null
  usedCount: number
  active: boolean
  categoryId?: string | null
  category?: {
    id: string
    name: string
    slug?: string
  } | null
  affiliateId?: string | null
  affiliate?: {
    id: string
    name: string
    storeName?: string | null
    affiliateCode?: string | null
    phone?: string | null
    affiliateCommissionRate?: number | null
  } | null
  affiliateCommissionRate?: number | null
  createdAt: string
}

export function CouponsPanel() {
  const user = useStore((s) => s.user)
  const [coupons, setCoupons] = useState<CouponData[]>([])
  const [categories, setCategories] = useState<CategoryItem[]>([])
  const [affiliates, setAffiliates] = useState<AffiliateUser[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [editingCoupon, setEditingCoupon] = useState<CouponData | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; code: string } | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Form state
  const [code, setCode] = useState('')
  const [discountType, setDiscountType] = useState<'PERCENTAGE' | 'FIXED'>('PERCENTAGE')
  const [discountValue, setDiscountValue] = useState<number | string>(10)
  const [minOrderAmount, setMinOrderAmount] = useState<number | string>(0)
  const [maxDiscount, setMaxDiscount] = useState<number | string>('')
  const [usageLimit, setUsageLimit] = useState<number | string>('')
  const [endDate, setEndDate] = useState('')
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('ALL')
  const [selectedAffiliateId, setSelectedAffiliateId] = useState<string>('NONE')
  const [affiliateCommissionRate, setAffiliateCommissionRate] = useState<number | string>(5)
  const [affiliateSearch, setAffiliateSearch] = useState('')

  const filteredAffiliates = React.useMemo(() => {
    const q = affiliateSearch.toLowerCase().trim()
    if (!q) return affiliates
    return affiliates.filter((a) => {
      return (
        a.name.toLowerCase().includes(q) ||
        (a.phone && a.phone.toLowerCase().includes(q)) ||
        (a.affiliateCode && a.affiliateCode.toLowerCase().includes(q)) ||
        (a.storeName && a.storeName.toLowerCase().includes(q)) ||
        (a.email && a.email.toLowerCase().includes(q))
      )
    })
  }, [affiliates, affiliateSearch])

  const currentSelectedAffiliate = React.useMemo(() => {
    if (selectedAffiliateId === 'NONE') return null
    return affiliates.find((a) => a.id === selectedAffiliateId) || null
  }, [affiliates, selectedAffiliateId])

  const fetchCoupons = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/coupons')
      const data = await res.json()
      if (data.ok && Array.isArray(data.coupons)) {
        setCoupons(data.coupons)
      }
    } catch {
      toast.error('Failed to load coupons')
    } finally {
      setLoading(false)
    }
  }

  const fetchCategories = async () => {
    try {
      const res = await fetch('/api/categories?flat=true')
      const data = await res.json()
      const list = data?.data?.categories || data?.categories || []
      if (Array.isArray(list)) {
        setCategories(list)
      }
    } catch {
      console.warn('Failed to fetch categories for coupons')
    }
  }

  const fetchAffiliates = async () => {
    try {
      const res = await fetch('/api/coupons?listAffiliates=true')
      const data = await res.json()
      if (data.ok && Array.isArray(data.affiliates)) {
        setAffiliates(data.affiliates)
      }
    } catch {
      console.warn('Failed to fetch affiliates list')
    }
  }

  useEffect(() => {
    fetchCoupons()
    fetchCategories()
    fetchAffiliates()
  }, [])

  const handleOpenCreateModal = () => {
    setEditingCoupon(null)
    resetForm()
    setModalOpen(true)
  }

  const handleOpenEditModal = (coupon: CouponData) => {
    setEditingCoupon(coupon)
    setCode(coupon.code)
    setDiscountType(coupon.discountType)
    setDiscountValue(coupon.discountValue)
    setMinOrderAmount(coupon.minOrderAmount || 0)
    setMaxDiscount(coupon.maxDiscount || '')
    setUsageLimit(coupon.usageLimit || '')
    setEndDate(coupon.endDate ? coupon.endDate.split('T')[0] : '')
    setSelectedCategoryId(coupon.categoryId || 'ALL')
    setSelectedAffiliateId(coupon.affiliateId || 'NONE')
    setAffiliateCommissionRate(coupon.affiliateCommissionRate || coupon.affiliate?.affiliateCommissionRate || 5)
    setModalOpen(true)
  }

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!code.trim()) {
      toast.error('Please enter a coupon code')
      return
    }

    setSubmitting(true)
    try {
      const payload: any = {
        code: code.trim().toUpperCase(),
        discountType,
        discountValue: Number(discountValue),
        minOrderAmount: Number(minOrderAmount) || 0,
        maxDiscount: maxDiscount ? Number(maxDiscount) : null,
        usageLimit: usageLimit ? Number(usageLimit) : null,
        endDate: endDate ? new Date(endDate).toISOString() : null,
        categoryId: selectedCategoryId === 'ALL' ? null : selectedCategoryId,
        affiliateId: selectedAffiliateId === 'NONE' ? null : selectedAffiliateId,
        affiliateCommissionRate: selectedAffiliateId !== 'NONE' ? (Number(affiliateCommissionRate) || 5) : null,
      }

      let res: Response
      if (editingCoupon) {
        payload.id = editingCoupon.id
        res = await fetch('/api/coupons', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      } else {
        res = await fetch('/api/coupons', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      }

      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Failed to save coupon')
        return
      }

      toast.success(
        editingCoupon
          ? `Promo code '${code.trim().toUpperCase()}' updated successfully!`
          : `Promo code '${code.trim().toUpperCase()}' created successfully!`
      )
      setModalOpen(false)
      resetForm()
      fetchCoupons()
    } catch {
      toast.error('Error saving coupon')
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggleActive = async (coupon: CouponData) => {
    try {
      const res = await fetch('/api/coupons', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: coupon.id, active: !coupon.active }),
      })
      if (!res.ok) throw new Error('Failed to update')
      setCoupons((prev) =>
        prev.map((c) => (c.id === coupon.id ? { ...c, active: !c.active } : c))
      )
      toast.success(`Coupon '${coupon.code}' ${!coupon.active ? 'activated' : 'deactivated'}`)
    } catch {
      toast.error('Failed to toggle coupon status')
    }
  }

  const handleDelete = (id: string, couponCode: string) => {
    setDeleteTarget({ id, code: couponCode })
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/coupons?id=${deleteTarget.id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed to delete')
      setCoupons((prev) => prev.filter((c) => c.id !== deleteTarget.id))
      toast.success(`Coupon '${deleteTarget.code}' deleted`)
      setDeleteTarget(null)
    } catch {
      toast.error('Failed to delete coupon')
    } finally {
      setDeleting(false)
    }
  }

  const resetForm = () => {
    setCode('')
    setDiscountType('PERCENTAGE')
    setDiscountValue(10)
    setMinOrderAmount(0)
    setMaxDiscount('')
    setUsageLimit('')
    setEndDate('')
    setSelectedCategoryId('ALL')
    setSelectedAffiliateId('NONE')
    setAffiliateCommissionRate(5)
    setEditingCoupon(null)
  }

  // Filtered coupons
  const filteredCoupons = coupons.filter((c) =>
    c.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.affiliate?.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.category?.name || '').toLowerCase().includes(searchQuery.toLowerCase())
  )

  const totalUsed = coupons.reduce((s, c) => s + (c.usedCount || 0), 0)
  const activeCount = coupons.filter((c) => c.active).length
  const affiliateLinkedCount = coupons.filter((c) => c.affiliateId).length
  const categorySpecificCount = coupons.filter((c) => c.categoryId).length

  return (
    <div className="space-y-6">
      {/* Top Header & Metrics */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Tag className="h-5 w-5 text-emerald-600" />
            Promo Codes &amp; Affiliate Marketing
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            Create custom promo codes, assign them exclusively to affiliates, and restrict discounts to specific product categories (e.g. Attar).
          </p>
        </div>

        <Button
          onClick={handleOpenCreateModal}
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs h-9 shadow-sm"
        >
          <Plus className="h-4 w-4 mr-1.5" />
          Create Promo Code
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <Card className="p-4 border border-gray-100 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
            <Tag className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-gray-500">Active Coupons</div>
            <div className="text-xl font-bold text-gray-900">{activeCount} / {coupons.length}</div>
          </div>
        </Card>

        <Card className="p-4 border border-gray-100 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-gray-500">Affiliate Promocodes</div>
            <div className="text-xl font-bold text-gray-900">
              {affiliateLinkedCount}
            </div>
          </div>
        </Card>

        <Card className="p-4 border border-gray-100 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-gray-500">Category-Specific</div>
            <div className="text-xl font-bold text-gray-900">
              {categorySpecificCount}
            </div>
          </div>
        </Card>

        <Card className="p-4 border border-gray-100 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-purple-50 text-purple-600">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-gray-500">Total Redeemed</div>
            <div className="text-xl font-bold text-gray-900">{totalUsed} times</div>
          </div>
        </Card>
      </div>

      {/* Search Bar */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="h-4 w-4 text-gray-400 absolute left-3 top-2.5" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search code, affiliate partner, or category..."
            className="pl-9 text-xs h-9 bg-white"
          />
        </div>
      </div>

      {/* Coupons Table */}
      <Card className="border border-gray-100 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-gray-50/70">
              <TableRow>
                <TableHead className="text-xs">Coupon Code</TableHead>
                <TableHead className="text-xs">Customer Discount</TableHead>
                <TableHead className="text-xs">Target Category</TableHead>
                <TableHead className="text-xs">Dedicated Affiliate</TableHead>
                <TableHead className="text-xs">Min. Order</TableHead>
                <TableHead className="text-xs">Usage / Limit</TableHead>
                <TableHead className="text-xs">Expiry</TableHead>
                <TableHead className="text-xs text-center">Active</TableHead>
                <TableHead className="text-xs text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-10 text-gray-400">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2 text-emerald-600" />
                    Loading promo codes...
                  </TableCell>
                </TableRow>
              ) : filteredCoupons.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-gray-400 text-xs">
                    No promo codes found. Click "Create Promo Code" to add your first discount voucher!
                  </TableCell>
                </TableRow>
              ) : (
                filteredCoupons.map((coupon) => (
                  <TableRow key={coupon.id} className="hover:bg-gray-50/60 transition">
                    {/* Code */}
                    <TableCell className="font-mono font-bold text-xs text-emerald-700">
                      <div className="flex items-center gap-1.5">
                        <span className="bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                          {coupon.code}
                        </span>
                        <button
                          type="button"
                          onClick={async () => {
                            await copyToClipboard(coupon.code)
                            toast.success(`Copied '${coupon.code}'`)
                          }}
                          className="text-gray-400 hover:text-gray-600 p-0.5"
                          title="Copy Code"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                      </div>
                    </TableCell>

                    {/* Discount */}
                    <TableCell className="text-xs font-semibold text-gray-800">
                      {coupon.discountType === 'PERCENTAGE' ? (
                        <span>
                          {coupon.discountValue}% OFF
                          {coupon.maxDiscount ? (
                            <span className="text-[10px] text-gray-400 block font-normal">
                              Max {formatBDT(coupon.maxDiscount)}
                            </span>
                          ) : null}
                        </span>
                      ) : (
                        <span>{formatBDT(coupon.discountValue)} Flat OFF</span>
                      )}
                    </TableCell>

                    {/* Target Category */}
                    <TableCell className="text-xs">
                      {coupon.category ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-50 text-sky-800 border border-sky-200 text-[11px] font-bold">
                          <Layers className="h-3 w-3 text-sky-600" />
                          {coupon.category.name}
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 text-[11px] font-medium">
                          Storewide (All)
                        </span>
                      )}
                    </TableCell>

                    {/* Dedicated Affiliate */}
                    <TableCell className="text-xs">
                      {coupon.affiliate ? (
                        <div>
                          <div className="font-semibold text-gray-900 flex items-center gap-1">
                            <Users className="h-3 w-3 text-amber-600" />
                            <span>{coupon.affiliate.name}</span>
                          </div>
                          <span className="text-[10px] text-emerald-700 font-mono font-bold bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded inline-block mt-0.5">
                            {coupon.affiliate.affiliateCode || 'AFF-USER'} • {coupon.affiliateCommissionRate || 5}% comm.
                          </span>
                        </div>
                      ) : (
                        <span className="text-gray-400 text-[11px] italic">None (Public)</span>
                      )}
                    </TableCell>

                    {/* Min Order */}
                    <TableCell className="text-xs text-gray-600">
                      {coupon.minOrderAmount > 0 ? formatBDT(coupon.minOrderAmount) : 'None'}
                    </TableCell>

                    {/* Usage */}
                    <TableCell className="text-xs text-gray-700">
                      <span className="font-semibold text-gray-900">{coupon.usedCount}</span>
                      <span className="text-gray-400"> / {coupon.usageLimit || '∞'}</span>
                    </TableCell>

                    {/* Expiry */}
                    <TableCell className="text-xs text-gray-600">
                      {coupon.endDate ? (
                        <span>{new Date(coupon.endDate).toLocaleDateString()}</span>
                      ) : (
                        <span className="text-emerald-600 text-[11px] font-medium">No Expiry</span>
                      )}
                    </TableCell>

                    {/* Active Switch */}
                    <TableCell className="text-center">
                      <Switch
                        checked={coupon.active}
                        onCheckedChange={() => handleToggleActive(coupon)}
                        aria-label="Toggle active status"
                      />
                    </TableCell>

                    {/* Actions */}
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenEditModal(coupon)}
                          className="h-8 w-8 p-0 text-sky-600 hover:text-sky-800 hover:bg-sky-50"
                          title="Edit coupon"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </Button>
                        {user?.role === 'ADMIN' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(coupon.id, coupon.code)}
                            className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                            title="Delete coupon"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Create / Edit Coupon Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-xl p-5 rounded-2xl bg-white shadow-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader className="pb-2 border-b">
            <DialogTitle className="text-base font-bold text-gray-900 flex items-center gap-2">
              <Tag className="h-5 w-5 text-emerald-600" />
              {editingCoupon ? `Edit Promo Code: ${editingCoupon.code}` : 'Create New Promo Code'}
            </DialogTitle>
            <DialogDescription className="text-xs text-gray-500">
              Configure promo code rules, assign it exclusively to an affiliate partner, and target specific categories.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveCoupon} className="space-y-4 py-2">
            {/* Promo Code */}
            <div>
              <Label className="text-xs font-semibold">Promo Code (Uppercase)</Label>
              <Input
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
                placeholder="e.g. OUD10, ATTAR20, WELCOME50"
                className="mt-1 font-mono uppercase text-xs h-9 font-bold"
                disabled={Boolean(editingCoupon)}
              />
              {editingCoupon && (
                <span className="text-[10px] text-gray-400 mt-0.5 block">
                  Promo code text cannot be modified once created.
                </span>
              )}
            </div>

            {/* Target Category Assignment */}
            <div className="bg-sky-50/60 p-3 rounded-xl border border-sky-100 space-y-1.5">
              <Label className="text-xs font-bold text-sky-950 flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-sky-600" />
                Target Product Category Restriction
              </Label>
              <p className="text-[11px] text-sky-700 leading-normal">
                Choose whether this promo code applies across the entire store or <strong>exclusively</strong> to a specific product category (e.g. Attar).
              </p>
              <select
                value={selectedCategoryId}
                onChange={(e) => setSelectedCategoryId(e.target.value)}
                className="w-full mt-1 h-9 rounded-md border border-sky-200 bg-white px-3 text-xs font-medium text-gray-800 focus:ring-2 focus:ring-sky-300"
              >
                <option value="ALL">🌟 All Products &amp; Categories (Storewide)</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    📦 {cat.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Dedicated Affiliate Assignment with Search */}
            <div className="bg-amber-50/60 p-3.5 rounded-xl border border-amber-200/80 space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-amber-600" />
                  Dedicated Affiliate Partner (Exclusive Promo Code)
                </Label>
                {selectedAffiliateId !== 'NONE' && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAffiliateId('NONE')
                      setAffiliateSearch('')
                    }}
                    className="text-[11px] font-semibold text-amber-800 hover:text-rose-600 underline"
                  >
                    Clear selection
                  </button>
                )}
              </div>
              <p className="text-[11px] text-amber-800 leading-normal">
                When a customer applies this promo code at checkout, this affiliate partner is <strong>automatically credited</strong> with the referral and earns sales commission!
              </p>

              {/* Selected Affiliate Indicator Card */}
              {currentSelectedAffiliate ? (
                <div className="p-2.5 rounded-lg bg-white border border-amber-300 shadow-2xs flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-800 font-bold flex items-center justify-center text-xs shrink-0">
                      {currentSelectedAffiliate.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-gray-900 truncate">
                        {currentSelectedAffiliate.name}{' '}
                        {currentSelectedAffiliate.storeName ? `(${currentSelectedAffiliate.storeName})` : ''}
                      </p>
                      <div className="flex items-center gap-2 text-[10px] text-gray-500">
                        <span className="font-mono text-emerald-700 font-bold bg-emerald-50 px-1 rounded">
                          {currentSelectedAffiliate.affiliateCode || 'NO-CODE'}
                        </span>
                        {currentSelectedAffiliate.phone && <span>📞 {currentSelectedAffiliate.phone}</span>}
                      </div>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedAffiliateId('NONE')}
                    className="h-7 text-[11px] border-amber-300 text-amber-900 hover:bg-amber-100"
                  >
                    Change
                  </Button>
                </div>
              ) : (
                <div className="text-[11px] text-slate-500 bg-white/70 p-2 rounded-lg border border-dashed border-amber-200">
                  <span className="font-semibold text-slate-700">No partner assigned.</span> Currently set as a General Public Store Promo Code. Search below to assign to an affiliate.
                </div>
              )}

              {/* Search bar for affiliates */}
              <div className="space-y-1.5">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                  <Input
                    type="text"
                    placeholder="Search affiliate by name, phone, code or shop..."
                    value={affiliateSearch}
                    onChange={(e) => setAffiliateSearch(e.target.value)}
                    className="pl-8 h-8 text-xs bg-white border-amber-200 focus-visible:ring-amber-400 rounded-lg"
                  />
                  {affiliateSearch && (
                    <button
                      type="button"
                      onClick={() => setAffiliateSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Search Results Dropdown List */}
                <div className="max-h-40 overflow-y-auto rounded-lg border border-amber-200/90 bg-white divide-y divide-gray-100 text-xs">
                  {/* Option for None */}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAffiliateId('NONE')
                      setAffiliateSearch('')
                    }}
                    className={`w-full text-left p-2 flex items-center justify-between hover:bg-amber-50 transition ${
                      selectedAffiliateId === 'NONE' ? 'bg-amber-50/80 font-bold' : ''
                    }`}
                  >
                    <span className="text-gray-700">❌ None (General Public Promo Code)</span>
                    {selectedAffiliateId === 'NONE' && (
                      <CheckCircle2 className="h-3.5 w-3.5 text-amber-600" />
                    )}
                  </button>

                  {filteredAffiliates.length === 0 ? (
                    <div className="p-3 text-center text-[11px] text-gray-500">
                      No affiliate partners found matching "{affiliateSearch}".
                    </div>
                  ) : (
                    filteredAffiliates.map((aff) => {
                      const isSelected = selectedAffiliateId === aff.id
                      return (
                        <button
                          key={aff.id}
                          type="button"
                          onClick={() => {
                            setSelectedAffiliateId(aff.id)
                            if (aff.affiliateCommissionRate) {
                              setAffiliateCommissionRate(aff.affiliateCommissionRate)
                            }
                            setAffiliateSearch('')
                          }}
                          className={`w-full text-left p-2 flex items-center justify-between hover:bg-amber-50 transition ${
                            isSelected ? 'bg-amber-100/70 font-semibold text-amber-950' : 'text-gray-800'
                          }`}
                        >
                          <div className="min-w-0 pr-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-gray-900">{aff.name}</span>
                              {aff.storeName && (
                                <span className="text-[10px] text-gray-500">({aff.storeName})</span>
                              )}
                              <span className="font-mono text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1 py-0.2 rounded">
                                {aff.affiliateCode || 'NO-CODE'}
                              </span>
                            </div>
                            <div className="text-[10px] text-gray-500 mt-0.5 flex items-center gap-2">
                              {aff.phone && <span>📞 {aff.phone}</span>}
                              {aff.affiliateCommissionRate ? (
                                <span>Default: {aff.affiliateCommissionRate}%</span>
                              ) : null}
                            </div>
                          </div>
                          {isSelected && <CheckCircle2 className="h-4 w-4 text-amber-700 shrink-0" />}
                        </button>
                      )
                    })
                  )}
                </div>
              </div>

              {/* Commission Rate if Affiliate Selected */}
              {selectedAffiliateId !== 'NONE' && (
                <div className="pt-1.5 border-t border-amber-200/60 flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-amber-900">
                    Affiliate Commission Rate for this Promo Code:
                  </span>
                  <div className="flex items-center gap-1.5 max-w-[140px]">
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={affiliateCommissionRate}
                      onChange={(e) => setAffiliateCommissionRate(e.target.value)}
                      className="h-8 text-xs bg-white text-right font-bold text-amber-950 border-amber-200"
                    />
                    <span className="text-xs font-bold text-amber-900">%</span>
                  </div>
                </div>
              )}
            </div>

            {/* Discount Type & Value */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-semibold">Customer Discount Type</Label>
                <select
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value as any)}
                  className="w-full mt-1 h-9 rounded-md border border-gray-200 bg-white px-3 text-xs"
                >
                  <option value="PERCENTAGE">Percentage (%)</option>
                  <option value="FIXED">Fixed Amount (৳)</option>
                </select>
              </div>

              <div>
                <Label className="text-xs font-semibold">
                  {discountType === 'PERCENTAGE' ? 'Discount Percentage (%)' : 'Discount Amount (৳)'}
                </Label>
                <Input
                  required
                  type="number"
                  min="1"
                  max={discountType === 'PERCENTAGE' ? '100' : '100000'}
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  className="mt-1 text-xs h-9"
                />
              </div>
            </div>

            {/* Min Order & Max Discount */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-semibold">Min. Eligible Amount (৳)</Label>
                <Input
                  type="number"
                  min="0"
                  value={minOrderAmount}
                  onChange={(e) => setMinOrderAmount(e.target.value)}
                  placeholder="0 (no minimum)"
                  className="mt-1 text-xs h-9"
                />
              </div>

              <div>
                <Label className="text-xs font-semibold">Max Discount Cap (৳)</Label>
                <Input
                  type="number"
                  min="0"
                  value={maxDiscount}
                  onChange={(e) => setMaxDiscount(e.target.value)}
                  placeholder="Optional max cap"
                  disabled={discountType === 'FIXED'}
                  className="mt-1 text-xs h-9"
                />
              </div>
            </div>

            {/* Usage Limit & Expiry Date */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-semibold">Usage Limit (Total uses)</Label>
                <Input
                  type="number"
                  min="1"
                  value={usageLimit}
                  onChange={(e) => setUsageLimit(e.target.value)}
                  placeholder="Unlimited"
                  className="mt-1 text-xs h-9"
                />
              </div>

              <div>
                <Label className="text-xs font-semibold">Expiry Date</Label>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="mt-1 text-xs h-9"
                />
              </div>
            </div>

            <DialogFooter className="pt-3 border-t">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setModalOpen(false)}
                className="text-xs h-9"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={submitting}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs h-9"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-1" />
                ) : editingCoupon ? (
                  'Update Promo Code'
                ) : (
                  'Create Promo Code'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        title="Delete Promo Code"
        description={
          <>
            Are you sure you want to permanently delete coupon{' '}
            <span className="font-mono font-bold text-gray-900">
              {deleteTarget?.code}
            </span>
            ? This action cannot be undone.
          </>
        }
        confirmLabel="Delete Coupon"
        cancelLabel="Keep It"
        variant="danger"
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  )
}
