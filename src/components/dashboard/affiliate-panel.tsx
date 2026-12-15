'use client'

import React, { useState, useEffect, useCallback } from 'react'
import {
  Users,
  DollarSign,
  Copy,
  Check,
  TrendingUp,
  Tag,
  Clock,
  Edit2,
  Loader2,
  Calendar,
  Calculator,
  RotateCcw,
  CheckCircle2,
  Search,
  QrCode,
  Download,
  Share2,
  ShoppingBag,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import QRCode from 'qrcode'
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

function getCurrentMonthStr() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

export function AffiliatePanel() {
  const user = useStore((s) => s.user)
  const isAdmin = user?.role === 'ADMIN'

  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [copiedLink, setCopiedLink] = useState(false)
  const [qrDataUrl, setQrDataUrl] = useState<string>('')

  // Member sub-pages & pagination
  const [memberTab, setMemberTab] = useState<'hub' | 'customers' | 'orders'>('hub')
  const [refPage, setRefPage] = useState(1)
  const [refSearch, setRefSearch] = useState('')
  const [orderMonth, setOrderMonth] = useState(getCurrentMonthStr())
  const [orderPage, setOrderPage] = useState(1)
  const [orderStatusFilter, setOrderStatusFilter] = useState('ALL')

  // Admin state: Monthly Commission & Referred Users
  const [adminTab, setAdminTab] = useState<'monthly' | 'referred' | 'personal'>('monthly')
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthStr())
  const [adminData, setAdminData] = useState<any>(null)
  const [adminLoading, setAdminLoading] = useState(false)
  const [settling, setSettling] = useState(false)
  const [referredSearch, setReferredSearch] = useState('')

  // Custom affiliate code dialog
  const [codeModalOpen, setCodeModalOpen] = useState(false)
  const [newCodeInput, setNewCodeInput] = useState('')
  const [updatingCode, setUpdatingCode] = useState(false)

  const fetchAffiliateData = useCallback(async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        refPage: String(refPage),
        refLimit: '10',
        refSearch: refSearch.trim(),
        orderMonth,
        orderPage: String(orderPage),
        orderLimit: '10',
        orderStatus: orderStatusFilter,
      })
      const res = await fetch(`/api/affiliate?${params.toString()}`)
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
  }, [refPage, refSearch, orderMonth, orderPage, orderStatusFilter])

  const fetchAdminData = useCallback(
    async (monthStr: string) => {
      if (!isAdmin) return
      try {
        setAdminLoading(true)
        const res = await fetch(`/api/affiliate?mode=admin&month=${encodeURIComponent(monthStr)}`)
        const json = await res.json()
        if (json.ok) {
          setAdminData(json)
        }
      } catch {
        toast.error('Failed to load admin referral report')
      } finally {
        setAdminLoading(false)
      }
    },
    [isAdmin]
  )

  useEffect(() => {
    fetchAffiliateData()
  }, [fetchAffiliateData])

  useEffect(() => {
    if (isAdmin) {
      fetchAdminData(selectedMonth)
    }
  }, [isAdmin, selectedMonth, fetchAdminData])

  useEffect(() => {
    const url = data?.affiliate?.referralUrl
    if (!url) return
    QRCode.toDataURL(url, {
      width: 360,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((dataUrl) => setQrDataUrl(dataUrl))
      .catch(() => setQrDataUrl(''))
  }, [data?.affiliate?.referralUrl])

  const handleDownloadQr = () => {
    if (!qrDataUrl) return
    const code = data?.affiliate?.code || 'REFERRAL'
    const canvas = document.createElement('canvas')
    canvas.width = 440
    canvas.height = 520
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Header band
    ctx.fillStyle = '#0284c7'
    ctx.fillRect(0, 0, canvas.width, 64)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 20px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('Scan to Join & Shop', canvas.width / 2, 40)

    const img = new Image()
    img.onload = () => {
      ctx.drawImage(img, 40, 84, 360, 360)
      ctx.fillStyle = '#0f172a'
      ctx.font = 'bold 22px monospace'
      ctx.textAlign = 'center'
      ctx.fillText(`Code: ${code}`, canvas.width / 2, 476)
      ctx.fillStyle = '#64748b'
      ctx.font = '13px sans-serif'
      ctx.fillText('Scan QR code to create your account', canvas.width / 2, 502)

      const link = document.createElement('a')
      link.download = `referral-qr-${code}.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
      toast.success('QR code card downloaded! Ready to post on social media.')
    }
    img.src = qrDataUrl
  }

  const handleShareNative = async () => {
    const url = data?.affiliate?.referralUrl
    const code = data?.affiliate?.code || ''
    if (!url) return
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'Join with my referral link',
          text: `Create your account using my referral code (${code})!`,
          url,
        })
        return
      } catch {
        // User cancelled or fallback to copy
      }
    }
    await copyReferralLink()
  }

  const handleCalculateMonthly = async () => {
    setSettling(true)
    try {
      const res = await fetch('/api/affiliate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'calculate_monthly', month: selectedMonth }),
      })
      const json = await res.json()
      if (!res.ok) {
        throw new Error(json.error || 'Failed to calculate monthly commission')
      }
      toast.success(json.message || 'Monthly commission settled!')
      await Promise.all([fetchAdminData(selectedMonth), fetchAffiliateData()])
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Settlement failed')
    } finally {
      setSettling(false)
    }
  }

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
      toast.success('Affiliate code updated!')
      setCodeModalOpen(false)
      fetchAffiliateData()
    } catch {
      toast.error('Failed to update code')
    } finally {
      setUpdatingCode(false)
    }
  }

  if (loading) {
    return (
      <div className="p-8 text-center text-gray-500">
        <Loader2 className="h-6 w-6 animate-spin mx-auto text-sky-600 mb-2" />
        <p className="text-xs">Loading Referral &amp; Affiliate Hub...</p>
      </div>
    )
  }

  const aff = data?.affiliate || {}
  const earnings = data?.earnings || []
  const referredUsers = data?.referredUsers || []
  const assignedCoupons = data?.assignedCoupons || []

  const monthlyAgents = adminData?.monthlyAgents || []
  const adminReferredUsers = (adminData?.referredUsersList || []).filter((u: any) => {
    if (!referredSearch.trim()) return true
    const q = referredSearch.toLowerCase()
    return (
      (u.name || '').toLowerCase().includes(q) ||
      (u.phone || '').toLowerCase().includes(q) ||
      (u.referrer?.name || '').toLowerCase().includes(q) ||
      (u.referrer?.affiliateCode || '').toLowerCase().includes(q)
    )
  })

  const totalEligibleThisMonth = monthlyAgents.reduce(
    (s: number, a: any) => s + (a.eligibleCommission || 0),
    0
  )

  const renderEarningStatusBadge = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return (
          <Badge variant="outline" className="text-[10px] bg-emerald-50 text-emerald-700 border-emerald-200">
            Credited
          </Badge>
        )
      case 'PAID':
        return (
          <Badge variant="outline" className="text-[10px] bg-sky-50 text-sky-700 border-sky-200">
            Paid
          </Badge>
        )
      case 'ELIGIBLE':
        return (
          <Badge variant="outline" className="text-[10px] bg-indigo-50 text-indigo-700 border-indigo-200">
            Eligible (Delivered)
          </Badge>
        )
      case 'REVERSED':
        return (
          <Badge variant="outline" className="text-[10px] bg-red-50 text-red-700 border-red-200">
            Reversed (Returned/Cancelled)
          </Badge>
        )
      default:
        return (
          <Badge variant="outline" className="text-[10px] bg-amber-50 text-amber-700 border-amber-200">
            Pending Delivery
          </Badge>
        )
    }
  }

  return (
    <div className="space-y-6">
      {/* Admin Switcher Tabs */}
      {isAdmin && (
        <Card className="p-3 bg-white border border-slate-200/80 rounded-2xl shadow-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            <Button
              size="sm"
              variant={adminTab === 'monthly' ? 'default' : 'outline'}
              onClick={() => setAdminTab('monthly')}
              className={`h-8 text-xs gap-1.5 ${
                adminTab === 'monthly' ? 'bg-sky-600 hover:bg-sky-700 text-white' : ''
              }`}
            >
              <Calculator className="w-3.5 h-3.5" />
              Monthly Commission Settlement
            </Button>
            <Button
              size="sm"
              variant={adminTab === 'referred' ? 'default' : 'outline'}
              onClick={() => setAdminTab('referred')}
              className={`h-8 text-xs gap-1.5 ${
                adminTab === 'referred' ? 'bg-sky-600 hover:bg-sky-700 text-white' : ''
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              All Referred Users ({adminData?.referredUsersList?.length || 0})
            </Button>
            <Button
              size="sm"
              variant={adminTab === 'personal' ? 'default' : 'outline'}
              onClick={() => setAdminTab('personal')}
              className={`h-8 text-xs gap-1.5 ${
                adminTab === 'personal' ? 'bg-sky-600 hover:bg-sky-700 text-white' : ''
              }`}
            >
              My Referral Hub
            </Button>
          </div>
          <span className="text-[11px] text-slate-500">
            Rule: Only <strong>DELIVERED</strong> orders qualify; returns automatically reverse commission.
          </span>
        </Card>
      )}

      {/* ================================================================ */}
      {/* ADMIN TAB 1: MONTHLY COMMISSION CALCULATION                      */}
      {/* ================================================================ */}
      {isAdmin && adminTab === 'monthly' && (
        <Card className="p-5 border border-slate-200/80 rounded-2xl shadow-xs space-y-4 bg-white">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-sky-600" />
                Monthly Commission Calculation (Delivered Orders Only)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Select a month to review eligible delivered orders and credit commission to agents. Returned/cancelled orders are excluded or reversed.
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <Input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="h-9 w-40 text-xs"
              />
              <Button
                size="sm"
                onClick={handleCalculateMonthly}
                disabled={settling || adminLoading || totalEligibleThisMonth <= 0}
                className="h-9 bg-emerald-600 hover:bg-emerald-700 text-white text-xs gap-1.5"
              >
                {settling ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                )}
                Calculate &amp; Credit ({formatBDT(totalEligibleThisMonth)})
              </Button>
            </div>
          </div>

          {adminLoading ? (
            <div className="py-8 text-center text-xs text-slate-500">
              <Loader2 className="w-5 h-5 animate-spin mx-auto text-sky-600 mb-2" />
              Loading monthly commission breakdown...
            </div>
          ) : monthlyAgents.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No referral orders found for <strong>{selectedMonth}</strong>.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-slate-50/70">
                  <TableRow>
                    <TableHead className="text-xs">Agent / Referrer</TableHead>
                    <TableHead className="text-xs">Code</TableHead>
                    <TableHead className="text-xs">Rate % (Admin Only)</TableHead>
                    <TableHead className="text-xs">Delivered Orders</TableHead>
                    <TableHead className="text-xs">Returned / Cancelled</TableHead>
                    <TableHead className="text-xs">Eligible to Credit</TableHead>
                    <TableHead className="text-xs">Already Settled</TableHead>
                    <TableHead className="text-xs">Reversed</TableHead>
                    <TableHead className="text-xs text-right">Agent Balance</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {monthlyAgents.map((a: any) => (
                    <TableRow key={a.affiliateId}>
                      <TableCell className="text-xs font-semibold text-slate-900">
                        <div>{a.name}</div>
                        <div className="text-[10px] font-mono text-slate-500">{a.phone}</div>
                      </TableCell>
                      <TableCell className="text-xs font-mono">{a.code || '—'}</TableCell>
                      <TableCell className="text-xs font-bold text-sky-700">{a.commissionRate}%</TableCell>
                      <TableCell className="text-xs">
                        {a.deliveredOrdersCount} / {a.totalMonthOrders}
                      </TableCell>
                      <TableCell className="text-xs text-red-600">{a.returnedOrdersCount}</TableCell>
                      <TableCell className="text-xs font-bold text-indigo-700">
                        {formatBDT(a.eligibleCommission)}
                        <span className="block text-[10px] font-normal text-slate-500">
                          ({a.eligibleOrdersCount} order{a.eligibleOrdersCount === 1 ? '' : 's'})
                        </span>
                      </TableCell>
                      <TableCell className="text-xs font-semibold text-emerald-700">
                        {formatBDT(a.settledCommission)}
                      </TableCell>
                      <TableCell className="text-xs font-semibold text-red-600">
                        {a.reversedCommission > 0 ? `-${formatBDT(a.reversedCommission)}` : '—'}
                      </TableCell>
                      <TableCell className="text-xs font-bold text-right text-slate-900">
                        {formatBDT(a.currentBalance)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </Card>
      )}

      {/* ================================================================ */}
      {/* ADMIN TAB 2: ALL REFERRED USERS LIST                             */}
      {/* ================================================================ */}
      {isAdmin && adminTab === 'referred' && (
        <Card className="p-5 border border-slate-200/80 rounded-2xl shadow-xs space-y-4 bg-white">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-purple-600" />
                Referred Users List ({adminReferredUsers.length})
              </h3>
              <p className="text-xs text-slate-500">
                View every customer who registered via a referral link, their referrer agent, and delivered/returned order counts.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={referredSearch}
                onChange={(e) => setReferredSearch(e.target.value)}
                placeholder="Search customer or referrer..."
                className="pl-8 h-8 text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-slate-50/70">
                <TableRow>
                  <TableHead className="text-xs">Customer</TableHead>
                  <TableHead className="text-xs">Phone</TableHead>
                  <TableHead className="text-xs">Referred By (Agent)</TableHead>
                  <TableHead className="text-xs">Joined Date</TableHead>
                  <TableHead className="text-xs">Total Orders</TableHead>
                  <TableHead className="text-xs">Delivered</TableHead>
                  <TableHead className="text-xs">Returned / Cancelled</TableHead>
                  <TableHead className="text-xs text-right">Delivered Sales</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {adminReferredUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-xs text-slate-400">
                      No referred users found.
                    </TableCell>
                  </TableRow>
                ) : (
                  adminReferredUsers.map((u: any) => (
                    <TableRow key={u.id}>
                      <TableCell className="text-xs font-semibold text-slate-900">{u.name}</TableCell>
                      <TableCell className="text-xs font-mono text-slate-600">{u.phone}</TableCell>
                      <TableCell className="text-xs">
                        {u.referrer ? (
                          <div>
                            <span className="font-semibold text-sky-700">{u.referrer.name}</span>
                            <span className="ml-1.5 font-mono text-[10px] bg-sky-50 px-1.5 py-0.5 rounded border border-sky-200">
                              {u.referrer.affiliateCode}
                            </span>
                          </div>
                        ) : (
                          '—'
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-slate-500">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-xs">{u.totalOrders}</TableCell>
                      <TableCell className="text-xs font-semibold text-emerald-700">{u.deliveredOrders}</TableCell>
                      <TableCell className="text-xs text-red-600">{u.returnedOrders}</TableCell>
                      <TableCell className="text-xs font-bold text-right text-slate-900">
                        {formatBDT(u.deliveredTotal || 0)}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}

      {/* ================================================================ */}
      {/* PERSONAL REFERRAL HUB (Hidden Commission % for Referral Users)   */}
      {/* ================================================================ */}
      {(!isAdmin || adminTab === 'personal') && (
        <>
          {/* Member Sub-Page Navigation Bar */}
          <Card className="p-2.5 bg-white border border-slate-200/80 rounded-2xl shadow-xs flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <Button
                size="sm"
                variant={memberTab === 'hub' ? 'default' : 'outline'}
                onClick={() => setMemberTab('hub')}
                className={`h-8 text-xs gap-1.5 ${
                  memberTab === 'hub' ? 'bg-sky-600 hover:bg-sky-700 text-white' : ''
                }`}
              >
                <QrCode className="w-3.5 h-3.5" />
                Referral Hub &amp; QR
              </Button>
              <Button
                size="sm"
                variant={memberTab === 'customers' ? 'default' : 'outline'}
                onClick={() => setMemberTab('customers')}
                className={`h-8 text-xs gap-1.5 ${
                  memberTab === 'customers' ? 'bg-sky-600 hover:bg-sky-700 text-white' : ''
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Referred Customers ({aff.totalReferred || 0})
              </Button>
              <Button
                size="sm"
                variant={memberTab === 'orders' ? 'default' : 'outline'}
                onClick={() => setMemberTab('orders')}
                className={`h-8 text-xs gap-1.5 ${
                  memberTab === 'orders' ? 'bg-sky-600 hover:bg-sky-700 text-white' : ''
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                Monthly Referral Orders
              </Button>
            </div>
            <span className="text-[11px] text-slate-500 px-2 hidden sm:inline">
              Code: <strong className="font-mono text-sky-700">{aff.code}</strong>
            </span>
          </Card>

          {memberTab === 'hub' && (
            <>
          {/* Top Metrics Grid (NO Commission Percentage for non-admin!) */}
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
                <div className="text-xs text-gray-500">Credited Earnings</div>
                <div className="text-xl font-bold text-gray-900">{formatBDT(aff.totalEarnings || 0)}</div>
              </div>
            </Card>

            <Card className="p-4 border border-gray-100 flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs text-gray-500">Pending Settlement</div>
                <div className="text-xl font-bold text-amber-700">{formatBDT(aff.pendingEarnings || 0)}</div>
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
                  When a new user registers through this link, their account is permanently linked to you. Successfully delivered orders are calculated by Admin after every month. Returned or cancelled orders are automatically deducted.
                </p>

                {/* Referred By Info */}
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-sky-200/80 text-xs">
                  <span className="text-slate-500 font-medium">Referred By:</span>
                  {aff.referredBy ? (
                    <span className="font-bold text-slate-900 flex items-center gap-1.5">
                      {aff.referredBy.name}
                      {aff.referredBy.affiliateCode && (
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200">
                          {aff.referredBy.affiliateCode}
                        </span>
                      )}
                    </span>
                  ) : (
                    <span className="text-slate-500 font-semibold">Direct Registration (No Referrer)</span>
                  )}
                </div>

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

                {/* Social Share Buttons */}
                <div className="flex items-center gap-2 flex-wrap pt-2">
                  <span className="text-[11px] font-semibold text-slate-500">Share on:</span>
                  <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(aff.referralUrl || '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-semibold transition shadow-xs"
                  >
                    Facebook
                  </a>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`Join using my referral link: ${aff.referralUrl || ''}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#25D366] hover:bg-[#20BD5A] text-white text-xs font-semibold transition shadow-xs"
                  >
                    WhatsApp
                  </a>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleShareNative}
                    className="h-8 text-xs gap-1.5 border-sky-200 text-sky-700 hover:bg-sky-50"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    Share Link
                  </Button>
                </div>
              </div>

              {/* Right: Referral QR Code Card */}
              <div className="shrink-0 bg-white border border-sky-200 rounded-2xl p-3.5 flex flex-col items-center gap-2 shadow-xs self-start md:self-center">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-sky-800 uppercase tracking-wider">
                  <QrCode className="w-3.5 h-3.5 text-sky-600" />
                  Referral QR Code
                </div>
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`Referral QR for ${aff.code}`}
                    className="w-36 h-36 rounded-lg border border-slate-100"
                  />
                ) : (
                  <div className="w-36 h-36 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 text-xs">
                    Generating...
                  </div>
                )}
                <span className="font-mono text-[11px] font-bold text-slate-700">{aff.code}</span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleDownloadQr}
                  disabled={!qrDataUrl}
                  className="h-7 w-full text-[11px] font-semibold border-sky-200 text-sky-700 hover:bg-sky-50 gap-1"
                >
                  <Download className="w-3 h-3" />
                  Download QR (PNG)
                </Button>
              </div>
            </div>
          </Card>

          {/* Linked Promo Codes (NO Commission % shown to referral user) */}
          {assignedCoupons.length > 0 && (
            <Card className="p-5 border border-gray-100 shadow-xs rounded-2xl">
              <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2 mb-3">
                <Tag className="h-4 w-4 text-emerald-600" />
                Your Dedicated Promo Codes
              </h3>
              <p className="text-xs text-gray-500 mb-4">
                Share these promo codes with your customers. Eligible delivered orders are settled monthly.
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
                        {isAdmin && c.affiliateCommissionRate != null && (
                          <>
                            Rate: <strong className="text-emerald-700">{c.affiliateCommissionRate}%</strong> •{' '}
                          </>
                        )}
                        Used: {c.usedCount} times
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

          {/* Commission Earnings History (NO Commission Rate column for non-admin!) */}
          <Card className="border border-gray-100 shadow-xs rounded-2xl overflow-hidden">
            <div className="p-4 border-b bg-gray-50/60 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-emerald-600" />
                  Commission Earnings History
                </h3>
                <p className="text-xs text-gray-500">
                  Only successfully delivered orders are eligible for monthly commission settlement
                </p>
              </div>
              {aff.reversedEarnings > 0 && (
                <span className="text-[11px] font-semibold text-red-600 inline-flex items-center gap-1">
                  <RotateCcw className="w-3 h-3" /> Reversed: -{formatBDT(aff.reversedEarnings)}
                </span>
              )}
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-gray-50/40">
                  <TableRow>
                    <TableHead className="text-xs">Date</TableHead>
                    <TableHead className="text-xs">Type</TableHead>
                    <TableHead className="text-xs">Order Number</TableHead>
                    <TableHead className="text-xs">Order Total</TableHead>
                    {isAdmin && <TableHead className="text-xs">Rate %</TableHead>}
                    <TableHead className="text-xs">Amount</TableHead>
                    <TableHead className="text-xs text-right">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {earnings.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={isAdmin ? 7 : 6} className="text-center py-8 text-gray-400 text-xs">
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
                        {isAdmin && (
                          <TableCell className="text-xs text-gray-600">
                            {e.rate != null ? `${e.rate}%` : '—'}
                          </TableCell>
                        )}
                        <TableCell
                          className={`text-xs font-bold ${
                            e.status === 'REVERSED' ? 'text-red-600 line-through' : 'text-emerald-600'
                          }`}
                        >
                          {e.status === 'REVERSED' ? `-${formatBDT(e.amount)}` : `+${formatBDT(e.amount)}`}
                        </TableCell>
                        <TableCell className="text-right">{renderEarningStatusBadge(e.status)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </Card>
            </>
          )}

          {/* ============================================================ */}
          {/* SEPARATE PAGE: REFERRED CUSTOMERS WITH PAGINATION            */}
          {/* ============================================================ */}
          {memberTab === 'customers' && (() => {
            const refPag = data?.referredPagination || { page: 1, limit: 10, total: referredUsers.length, totalPages: 1 }
            return (
              <Card className="border border-gray-100 shadow-xs rounded-2xl overflow-hidden bg-white">
                <div className="p-4 sm:p-5 border-b bg-gray-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                      <Users className="h-4 w-4 text-purple-600" />
                      Customers Registered from Your Referral Code ({aff.totalReferred || 0})
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Every customer who created an account using your referral link or code
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="relative w-56">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <Input
                        value={refSearch}
                        onChange={(e) => {
                          setRefSearch(e.target.value)
                          setRefPage(1)
                        }}
                        placeholder="Search name or phone..."
                        className="pl-8 h-8 text-xs bg-white"
                      />
                    </div>
                    <Badge variant="outline" className="text-[11px] bg-purple-50 text-purple-700 border-purple-200 h-8 px-2.5">
                      Total Accounts: {aff.totalReferred || 0}
                    </Badge>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-gray-50/40">
                      <TableRow>
                        <TableHead className="text-xs">#</TableHead>
                        <TableHead className="text-xs">Customer Name</TableHead>
                        <TableHead className="text-xs">Phone</TableHead>
                        <TableHead className="text-xs">Orders Placed</TableHead>
                        <TableHead className="text-xs text-right">Joined Date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {referredUsers.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-10 text-gray-400 text-xs">
                            No customers have created an account using your referral code yet.
                          </TableCell>
                        </TableRow>
                      ) : (
                        referredUsers.map((u: any, idx: number) => (
                          <TableRow key={u.id} className="hover:bg-gray-50/50">
                            <TableCell className="text-xs text-gray-400 font-mono">
                              {(refPag.page - 1) * refPag.limit + idx + 1}
                            </TableCell>
                            <TableCell className="text-xs font-semibold text-gray-900">{u.name}</TableCell>
                            <TableCell className="text-xs font-mono text-gray-500">{u.phone}</TableCell>
                            <TableCell className="text-xs text-gray-700">{u.totalOrders ?? 0}</TableCell>
                            <TableCell className="text-xs text-gray-500 text-right">
                              {new Date(u.createdAt).toLocaleDateString()}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>

                {/* Pagination Bar */}
                <div className="px-4 py-3 border-t bg-gray-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="text-xs text-slate-500">
                    Page <strong>{refPag.page}</strong> of <strong>{refPag.totalPages}</strong> ({refPag.total} record{refPag.total === 1 ? '' : 's'})
                  </span>
                  <div className="flex items-center gap-1 flex-wrap">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={refPag.page <= 1}
                      onClick={() => setRefPage((p) => Math.max(1, p - 1))}
                      className="h-7 px-2 text-xs"
                    >
                      <ChevronLeft className="w-3.5 h-3.5 mr-0.5" /> Prev
                    </Button>
                    {Array.from({ length: refPag.totalPages }, (_, i) => i + 1)
                      .filter((p) => p === 1 || p === refPag.totalPages || Math.abs(p - refPag.page) <= 2)
                      .map((p, i, arr) => (
                        <React.Fragment key={p}>
                          {i > 0 && arr[i - 1] !== p - 1 && (
                            <span className="px-1 text-xs text-slate-400">...</span>
                          )}
                          <Button
                            size="sm"
                            variant={p === refPag.page ? 'default' : 'outline'}
                            onClick={() => setRefPage(p)}
                            className={`h-7 min-w-[28px] px-2 text-xs ${
                              p === refPag.page ? 'bg-sky-600 hover:bg-sky-700 text-white' : ''
                            }`}
                          >
                            {p}
                          </Button>
                        </React.Fragment>
                      ))}
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={refPag.page >= refPag.totalPages}
                      onClick={() => setRefPage((p) => Math.min(refPag.totalPages, p + 1))}
                      className="h-7 px-2 text-xs"
                    >
                      Next <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                    </Button>
                  </div>
                </div>
              </Card>
            )
          })()}

          {/* ============================================================ */}
          {/* SEPARATE PAGE: MONTHLY REFERRAL ORDERS WITH PAGINATION       */}
          {/* ============================================================ */}
          {memberTab === 'orders' && (() => {
            const monthlyOrders = data?.monthlyOrders || []
            const summary = data?.monthlyOrdersSummary || {
              month: orderMonth,
              totalOrders: 0,
              deliveredOrders: 0,
              pendingOrders: 0,
              returnedOrders: 0,
              totalSales: 0,
              commission: 0,
            }
            const ordPag = data?.ordersPagination || { page: 1, limit: 10, total: monthlyOrders.length, totalPages: 1 }

            return (
              <div className="space-y-4">
                <Card className="p-4 sm:p-5 border border-gray-100 shadow-xs rounded-2xl bg-white space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        <ShoppingBag className="w-4 h-4 text-sky-600" />
                        Monthly Orders from Your Referral Code ({summary.month})
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Track orders placed by your referred customers or promo code each month. Only successfully delivered orders earn commission.
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <Input
                        type="month"
                        value={orderMonth}
                        onChange={(e) => {
                          setOrderMonth(e.target.value)
                          setOrderPage(1)
                        }}
                        className="h-8 w-36 text-xs"
                      />
                      <select
                        value={orderStatusFilter}
                        onChange={(e) => {
                          setOrderStatusFilter(e.target.value)
                          setOrderPage(1)
                        }}
                        className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
                      >
                        <option value="ALL">All Status</option>
                        <option value="DELIVERED">Delivered</option>
                        <option value="PENDING">Pending</option>
                        <option value="CONFIRMED">Confirmed</option>
                        <option value="SHIPPED">Shipped</option>
                        <option value="CANCELLED">Cancelled</option>
                      </select>
                    </div>
                  </div>

                  {/* Monthly Summary Mini-Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-[10px] font-semibold text-slate-500 uppercase">Total Orders</span>
                      <div className="text-base font-bold text-slate-900">{summary.totalOrders}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-100">
                      <span className="text-[10px] font-semibold text-emerald-700 uppercase">Delivered</span>
                      <div className="text-base font-bold text-emerald-700">{summary.deliveredOrders}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-100">
                      <span className="text-[10px] font-semibold text-amber-700 uppercase">In Progress</span>
                      <div className="text-base font-bold text-amber-700">{summary.pendingOrders}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-100">
                      <span className="text-[10px] font-semibold text-rose-700 uppercase">Returned / Cancelled</span>
                      <div className="text-base font-bold text-rose-700">{summary.returnedOrders}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-100 col-span-2 sm:col-span-1">
                      <span className="text-[10px] font-semibold text-sky-700 uppercase">Month Commission</span>
                      <div className="text-base font-bold text-sky-700">{formatBDT(summary.commission || 0)}</div>
                    </div>
                  </div>
                </Card>

                <Card className="border border-gray-100 shadow-xs rounded-2xl overflow-hidden bg-white">
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader className="bg-gray-50/40">
                        <TableRow>
                          <TableHead className="text-xs">Order #</TableHead>
                          <TableHead className="text-xs">Date</TableHead>
                          <TableHead className="text-xs">Customer</TableHead>
                          <TableHead className="text-xs">Items</TableHead>
                          <TableHead className="text-xs">Order Total</TableHead>
                          <TableHead className="text-xs">Order Status</TableHead>
                          <TableHead className="text-xs">Commission</TableHead>
                          <TableHead className="text-xs text-right">Settlement</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {monthlyOrders.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={8} className="text-center py-10 text-gray-400 text-xs">
                              No referral orders found for {orderMonth}.
                            </TableCell>
                          </TableRow>
                        ) : (
                          monthlyOrders.map((o: any) => (
                            <TableRow key={o.id} className="hover:bg-gray-50/50">
                              <TableCell className="text-xs font-mono font-bold text-slate-800">
                                #{o.orderNumber}
                              </TableCell>
                              <TableCell className="text-xs text-slate-500">
                                {new Date(o.createdAt).toLocaleDateString()}
                              </TableCell>
                              <TableCell className="text-xs">
                                <div className="font-semibold text-slate-900">{o.customerName}</div>
                                <div className="text-[10px] font-mono text-slate-400">{o.customerPhone}</div>
                              </TableCell>
                              <TableCell className="text-xs text-slate-600">{o.itemsCount}</TableCell>
                              <TableCell className="text-xs font-semibold text-slate-800">
                                {formatBDT(o.total || 0)}
                              </TableCell>
                              <TableCell>
                                <Badge
                                  variant="outline"
                                  className={`text-[10px] ${
                                    o.status === 'DELIVERED'
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                      : o.status === 'CANCELLED'
                                      ? 'bg-red-50 text-red-700 border-red-200'
                                      : 'bg-sky-50 text-sky-700 border-sky-200'
                                  }`}
                                >
                                  {o.status}
                                </Badge>
                              </TableCell>
                              <TableCell
                                className={`text-xs font-bold ${
                                  o.commissionStatus === 'REVERSED'
                                    ? 'text-red-600 line-through'
                                    : o.commissionAmount > 0
                                    ? 'text-emerald-600'
                                    : 'text-slate-400'
                                }`}
                              >
                                {o.commissionStatus === 'REVERSED'
                                  ? `-${formatBDT(o.commissionAmount)}`
                                  : formatBDT(o.commissionAmount || 0)}
                              </TableCell>
                              <TableCell className="text-right">
                                {renderEarningStatusBadge(o.commissionStatus)}
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Pagination Bar */}
                  <div className="px-4 py-3 border-t bg-gray-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-xs text-slate-500">
                      Page <strong>{ordPag.page}</strong> of <strong>{ordPag.totalPages}</strong> ({ordPag.total} order{ordPag.total === 1 ? '' : 's'})
                    </span>
                    <div className="flex items-center gap-1 flex-wrap">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={ordPag.page <= 1}
                        onClick={() => setOrderPage((p) => Math.max(1, p - 1))}
                        className="h-7 px-2 text-xs"
                      >
                        <ChevronLeft className="w-3.5 h-3.5 mr-0.5" /> Prev
                      </Button>
                      {Array.from({ length: ordPag.totalPages }, (_, i) => i + 1)
                        .filter((p) => p === 1 || p === ordPag.totalPages || Math.abs(p - ordPag.page) <= 2)
                        .map((p, i, arr) => (
                          <React.Fragment key={p}>
                            {i > 0 && arr[i - 1] !== p - 1 && (
                              <span className="px-1 text-xs text-slate-400">...</span>
                            )}
                            <Button
                              size="sm"
                              variant={p === ordPag.page ? 'default' : 'outline'}
                              onClick={() => setOrderPage(p)}
                              className={`h-7 min-w-[28px] px-2 text-xs ${
                                p === ordPag.page ? 'bg-sky-600 hover:bg-sky-700 text-white' : ''
                              }`}
                            >
                              {p}
                            </Button>
                          </React.Fragment>
                        ))}
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={ordPag.page >= ordPag.totalPages}
                        onClick={() => setOrderPage((p) => Math.min(ordPag.totalPages, p + 1))}
                        className="h-7 px-2 text-xs"
                      >
                        Next <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                      </Button>
                    </div>
                  </div>
                </Card>
              </div>
            )
          })()}
        </>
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
