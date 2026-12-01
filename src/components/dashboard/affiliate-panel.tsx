'use client'

import React, { useState, useEffect } from 'react'
import {
  Users,
  DollarSign,
  Copy,
  Check,
  TrendingUp,
  Share2,
  Tag,
  Clock,
  Sparkles,
  Edit2,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  Loader2,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { copyToClipboard } from '@/lib/clipboard'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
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

export function AffiliatePanel() {
  const user = useStore((s) => s.user)
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [copiedLink, setCopiedLink] = useState(false)
  const [copiedCode, setCopiedCode] = useState(false)

  // Custom affiliate code dialog
  const [codeModalOpen, setCodeModalOpen] = useState(false)
  const [newCodeInput, setNewCodeInput] = useState('')
  const [updatingCode, setUpdatingCode] = useState(false)

  const fetchAffiliateData = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/affiliate')
      const json = await res.json()
      if (json.ok) {
        setData(json)
        setNewCodeInput(json.affiliate?.code || '')
      }
    } catch {
      toast.error('Failed to load affiliate information')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAffiliateData()
  }, [])

  const copyReferralLink = async () => {
    if (!data?.affiliate?.referralUrl) return
    const success = await copyToClipboard(data.affiliate.referralUrl)
    if (success) {
      setCopiedLink(true)
      toast.success('Referral link copied to clipboard!')
      setTimeout(() => setCopiedLink(false), 2500)
    } else {
      toast.error('Failed to copy. Please copy manually.')
    }
  }

  const copyAffiliateCode = async () => {
    if (!data?.affiliate?.code) return
    const success = await copyToClipboard(data.affiliate.code)
    if (success) {
      setCopiedCode(true)
      toast.success(`Affiliate code '${data.affiliate.code}' copied!`)
      setTimeout(() => setCopiedCode(false), 2500)
    } else {
      toast.error('Failed to copy. Please copy manually.')
    }
  }

  const handleUpdateCode = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newCodeInput.trim()) {
      toast.error('Please enter an affiliate code')
      return
    }

    setUpdatingCode(true)
    try {
      const res = await fetch('/api/affiliate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: newCodeInput.trim() }),
      })
      const json = await res.json()
      if (!res.ok) {
        toast.error(json.error || 'Failed to update affiliate code')
        return
      }

      toast.success('Affiliate code updated successfully!')
      setCodeModalOpen(false)
      fetchAffiliateData()
    } catch {
      toast.error('Error updating code')
    } finally {
      setUpdatingCode(false)
    }
  }

  if (loading) {
    return (
      <div className="py-20 text-center text-gray-400">
        <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2 text-sky-600" />
        <p className="text-xs">Loading affiliate hub...</p>
      </div>
    )
  }

  const aff = data?.affiliate || {}
  const earnings = data?.earnings || []
  const referredUsers = data?.referredUsers || []
  const assignedCoupons = data?.assignedCoupons || []

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
          <Share2 className="h-5 w-5 text-sky-600" />
          Affiliate &amp; Representative Marketing
        </h2>
        <p className="text-xs text-gray-500 mt-1">
          Share your referral link or custom promo codes. When customers register or shop, you earn direct commission!
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 border border-gray-100 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
            <DollarSign className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-gray-500">Available Balance</div>
            <div className="text-xl font-bold text-emerald-600">{formatBDT(aff.balance || 0)}</div>
          </div>
        </Card>

        <Card className="p-4 border border-gray-100 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-gray-500">Total Lifetime Earnings</div>
            <div className="text-xl font-bold text-gray-900">{formatBDT(aff.totalEarnings || 0)}</div>
          </div>
        </Card>

        <Card className="p-4 border border-gray-100 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-purple-50 text-purple-600">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-gray-500">Referred Customers</div>
            <div className="text-xl font-bold text-gray-900">{aff.totalReferred || 0}</div>
          </div>
        </Card>

        <Card className="p-4 border border-gray-100 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-gray-500">Commission Rate</div>
            <div className="text-xl font-bold text-gray-900">{aff.commissionRate || 5.0}%</div>
          </div>
        </Card>
      </div>

      {/* Referral Link & Affiliate Code Banner */}
      <Card className="p-5 border border-sky-100 bg-gradient-to-r from-sky-50/70 via-cyan-50/40 to-white shadow-xs rounded-2xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-700 bg-sky-100/80 px-2.5 py-0.5 rounded-md">
                Your Representative ID
              </span>
              <span className="font-mono font-black text-gray-900 text-sm bg-white px-2.5 py-0.5 rounded border border-sky-200">
                {aff.code}
              </span>
              <button
                type="button"
                onClick={() => setCodeModalOpen(true)}
                className="text-xs text-sky-600 hover:text-sky-800 flex items-center gap-1 font-semibold"
                title="Customize Code"
              >
                <Edit2 className="h-3 w-3" /> Customize
              </button>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed">
              When a new user registers through this link, their account is permanently linked to you. You earn a {aff.commissionRate}% commission every time they purchase!
            </p>

            {/* Link display & copy */}
            <div className="flex items-center gap-2 max-w-xl pt-1">
              <Input
                readOnly
                value={aff.referralUrl || ''}
                className="h-9 text-xs bg-white font-mono text-gray-700 border-sky-200"
              />
              <Button
                onClick={copyReferralLink}
                className="h-9 px-4 text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white shrink-0 shadow-xs"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 mr-1 text-white" /> Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 mr-1" /> Copy Link
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* Linked Promo Codes */}
      {assignedCoupons.length > 0 && (
        <Card className="p-5 border border-gray-100 shadow-xs rounded-2xl">
          <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2 mb-3">
            <Tag className="h-4 w-4 text-emerald-600" />
            Your Dedicated Promo Codes
          </h3>
          <p className="text-xs text-gray-500 mb-4">
            Give these promo codes to your customers. Customers receive discounts, and you automatically earn commission upon checkout!
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {assignedCoupons.map((c: any) => (
              <div
                key={c.id}
                className="border border-dashed border-emerald-300 bg-emerald-50/60 rounded-xl p-3 flex items-center justify-between gap-2"
              >
                <div>
                  <div className="font-mono font-bold text-sm text-emerald-800 flex items-center gap-1.5 flex-wrap">
                    <span>{c.code}</span>
                    <span className="text-[10px] font-sans font-semibold px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-200">
                      {c.category?.name ? `${c.category.name} Only` : 'Storewide'}
                    </span>
                  </div>
                  <div className="text-xs text-gray-600 mt-0.5">
                    {c.discountType === 'PERCENTAGE' ? `${c.discountValue}% Discount` : `${formatBDT(c.discountValue)} Off`}
                    {c.category?.name ? ` on ${c.category.name}` : ''}
                  </div>
                  <div className="text-[10px] text-gray-500 mt-0.5 font-medium">
                    Your Commission: <strong className="text-emerald-700 font-bold">{c.affiliateCommissionRate || 5}%</strong> • Used: {c.usedCount} times
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    await copyToClipboard(c.code)
                    toast.success(`Copied code '${c.code}'`)
                  }}
                  className="h-7 px-2.5 text-xs text-emerald-700 border-emerald-200 hover:bg-emerald-100 shrink-0"
                >
                  <Copy className="h-3 w-3 mr-1" /> Copy
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Commission Earnings History */}
      <Card className="border border-gray-100 shadow-xs rounded-2xl overflow-hidden">
        <div className="p-4 border-b bg-gray-50/60 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-emerald-600" />
              Commission Earnings History
            </h3>
            <p className="text-xs text-gray-500">Record of all commissions generated from your referrals and promo codes</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-gray-50/40">
              <TableRow>
                <TableHead className="text-xs">Date</TableHead>
                <TableHead className="text-xs">Type</TableHead>
                <TableHead className="text-xs">Order Number</TableHead>
                <TableHead className="text-xs">Order Total</TableHead>
                <TableHead className="text-xs">Commission Rate</TableHead>
                <TableHead className="text-xs">Amount Earned</TableHead>
                <TableHead className="text-xs text-right">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {earnings.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-gray-400 text-xs">
                    No commissions recorded yet. Share your referral link to start earning!
                  </TableCell>
                </TableRow>
              ) : (
                earnings.map((e: any) => (
                  <TableRow key={e.id} className="hover:bg-gray-50/50 transition">
                    <TableCell className="text-xs text-gray-600">
                      {new Date(e.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-xs font-semibold text-gray-800">
                      {e.type === 'PROMO_USAGE' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                          <Tag className="h-3 w-3" /> Promo: {e.couponCode}
                        </span>
                      ) : (
                        <span className="text-sky-700 bg-sky-50 px-2 py-0.5 rounded">
                          Referral Order
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs font-mono text-gray-700">
                      {e.orderNumber ? `#${e.orderNumber}` : '—'}
                    </TableCell>
                    <TableCell className="text-xs text-gray-600">
                      {e.orderTotal ? formatBDT(e.orderTotal) : '—'}
                    </TableCell>
                    <TableCell className="text-xs text-gray-600">{e.rate}%</TableCell>
                    <TableCell className="text-xs font-bold text-emerald-600">
                      +{formatBDT(e.amount)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge
                        variant="outline"
                        className={`text-[10px] ${
                          e.status === 'APPROVED'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : e.status === 'PAID'
                            ? 'bg-sky-50 text-sky-700 border-sky-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {e.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Referred Customers List */}
      {referredUsers.length > 0 && (
        <Card className="border border-gray-100 shadow-xs rounded-2xl overflow-hidden">
          <div className="p-4 border-b bg-gray-50/60">
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <Users className="h-4 w-4 text-purple-600" />
              Referred Customers ({referredUsers.length})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-gray-50/40">
                <TableRow>
                  <TableHead className="text-xs">Customer Name</TableHead>
                  <TableHead className="text-xs">Phone</TableHead>
                  <TableHead className="text-xs text-right">Joined Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {referredUsers.map((u: any) => (
                  <TableRow key={u.id} className="hover:bg-gray-50/50">
                    <TableCell className="text-xs font-medium text-gray-900">{u.name}</TableCell>
                    <TableCell className="text-xs font-mono text-gray-500">{u.phone}</TableCell>
                    <TableCell className="text-xs text-gray-500 text-right">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}

      {/* Customize Affiliate Code Dialog */}
      <Dialog open={codeModalOpen} onOpenChange={setCodeModalOpen}>
        <DialogContent className="max-w-sm p-5 rounded-2xl bg-white shadow-xl">
          <DialogHeader className="pb-2 border-b">
            <DialogTitle className="text-base font-bold text-gray-900">
              Customize Affiliate Code
            </DialogTitle>
            <DialogDescription className="text-xs text-gray-500">
              Create a custom branded code for your referral links (e.g. AFF-SALES1, VIP-SHOP)
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUpdateCode} className="space-y-4 py-2">
            <div>
              <Label className="text-xs font-semibold">New Affiliate Code</Label>
              <Input
                required
                value={newCodeInput}
                onChange={(e) => setNewCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
                placeholder="e.g. AFF-RAHIM"
                className="mt-1 font-mono uppercase text-xs h-9 font-bold"
              />
              <p className="text-[11px] text-gray-400 mt-1">Alphanumeric, uppercase, min 3 characters.</p>
            </div>

            <DialogFooter className="pt-3 border-t">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCodeModalOpen(false)}
                className="text-xs h-8"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={updatingCode}
                className="bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs h-8"
              >
                {updatingCode ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : 'Save Code'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
