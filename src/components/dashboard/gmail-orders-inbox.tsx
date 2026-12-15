'use client'

import React, { useState, useMemo } from 'react'
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  Filter,
  Loader2,
  Mail,
  MapPin,
  MinusSquare,
  Package,
  PackageCheck,
  Phone,
  Printer,
  RefreshCw,
  Search,
  ShoppingCart,
  Square,
  Tag,
  Truck,
  User as UserIcon,
  XCircle,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Building2,
  Home as HomeIcon,
  CheckSquare,
  AlertCircle,
  RotateCcw,
  Info,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import type { OrderDTO } from '@/lib/dto/order.dto'

interface GmailOrdersInboxProps {
  orders: OrderDTO[]
  user: {
    id?: string
    name?: string
    email?: string | null
    role?: string
  }
  loading?: boolean
  onRefresh: () => void | Promise<void>
}

type OrderStatus = 'ALL' | 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED'

export function GmailOrdersInbox({ orders, user, loading = false, onRefresh }: GmailOrdersInboxProps) {
  const isStaff = user.role === 'ADMIN' || user.role === 'ORDER_MANAGER'

  // Selected Order for Detail View (null = list view, object = detailed view)
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null)

  // Multi-select for bulk operations
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [warehouses, setWarehouses] = useState<Array<{ id: string; name: string; code: string; isActive?: boolean }>>([])

  React.useEffect(() => {
    if (!isStaff) return
    fetch('/api/inventory')
      .then((r) => r.json())
      .then((d) => {
        if (d.ok && Array.isArray(d.warehouses)) {
          setWarehouses(d.warehouses.filter((w: any) => w.isActive !== false))
        }
      })
      .catch(() => {})
  }, [isStaff])

  // Filter & Search states
  const [activeTab, setActiveTab] = useState<OrderStatus>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [channelFilter, setChannelFilter] = useState<'ALL' | 'HOME' | 'HUB'>('ALL')
  const [isBulkOperating, setIsBulkOperating] = useState(false)
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null)

  // Customer cancellation modal state
  const [cancelModalOpen, setCancelModalOpen] = useState(false)
  const [cancelReasonPreset, setCancelReasonPreset] = useState('Ordered by mistake')
  const [cancelCustomReason, setCancelCustomReason] = useState('')
  const [isSubmittingCancel, setIsSubmittingCancel] = useState(false)

  // Customer refund request modal state
  const [refundModalOpen, setRefundModalOpen] = useState(false)
  const [refundReasonPreset, setRefundReasonPreset] = useState('Damaged or defective item')
  const [refundCustomReason, setRefundCustomReason] = useState('')
  const [isSubmittingRefund, setIsSubmittingRefund] = useState(false)

  // Current active order object
  const activeOrder = useMemo(() => {
    if (!selectedOrderId) return null
    return orders.find((o) => o.id === selectedOrderId) || null
  }, [orders, selectedOrderId])

  // Counts by status
  const counts = useMemo(() => {
    return {
      ALL: orders.length,
      PENDING: orders.filter((o) => o.status === 'PENDING').length,
      CONFIRMED: orders.filter((o) => o.status === 'CONFIRMED').length,
      SHIPPED: orders.filter((o) => o.status === 'SHIPPED').length,
      DELIVERED: orders.filter((o) => o.status === 'DELIVERED').length,
      CANCELLED: orders.filter((o) => o.status === 'CANCELLED').length,
    }
  }, [orders])

  // Filtered orders based on Tab, Channel & Search query
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      // Tab filter
      if (activeTab !== 'ALL' && order.status !== activeTab) return false

      // Channel filter
      const isHub = order.deliveryChannel === 'DELIVERY_HUB' || (typeof order.address === 'string' && order.address.includes('DELIVERY_HUB'))
      if (channelFilter === 'HOME' && isHub) return false
      if (channelFilter === 'HUB' && !isHub) return false

      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim()
        const orderNum = (order.orderNumber || '').toLowerCase()
        const recipient = (order.recipientName || '').toLowerCase()
        const phone = (order.phone || '').toLowerCase()
        const address = (order.address || '').toLowerCase()
        const customerName = (order.user?.name || '').toLowerCase()
        const items = (order.items || []).map((it) => it.name.toLowerCase()).join(' ')

        if (
          !orderNum.includes(query) &&
          !recipient.includes(query) &&
          !phone.includes(query) &&
          !address.includes(query) &&
          !customerName.includes(query) &&
          !items.includes(query)
        ) {
          return false
        }
      }

      return true
    })
  }, [orders, activeTab, channelFilter, searchQuery])

  // Selection helpers
  const allFilteredSelected = filteredOrders.length > 0 && filteredOrders.every((o) => selectedIds.has(o.id))
  const someFilteredSelected = filteredOrders.some((o) => selectedIds.has(o.id))

  const handleToggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(filteredOrders.map((o) => o.id)))
    }
  }

  const handleToggleSelectOne = (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  // Bulk status update
  const handleBulkStatusUpdate = async (newStatus: 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED') => {
    if (selectedIds.size === 0) return
    if (!isStaff) {
      toast.error('Only administrators or order managers can update order status')
      return
    }

    const requiredSourceStatus: Record<'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED', string[]> = {
      CONFIRMED: ['PENDING'],
      SHIPPED: ['CONFIRMED'],
      DELIVERED: ['SHIPPED'],
      CANCELLED: ['PENDING', 'CONFIRMED', 'SHIPPED'],
    }

    const selectedOrdersList = orders.filter((o) => selectedIds.has(o.id))
    const eligibleOrders = selectedOrdersList.filter((o) =>
      requiredSourceStatus[newStatus].includes(o.status)
    )

    if (eligibleOrders.length === 0) {
      if (newStatus === 'CONFIRMED') {
        toast.error('Only pending orders can be confirmed. Confirmed orders cannot be reconfirmed.')
      } else if (newStatus === 'SHIPPED') {
        toast.error('Order must be confirmed before it can be shipped.')
      } else if (newStatus === 'DELIVERED') {
        toast.error('Only shipped orders can be marked as delivered.')
      } else {
        toast.error('Selected orders cannot be cancelled.')
      }
      return
    }

    if (newStatus === 'CANCELLED') {
      const confirmed = window.confirm(`Are you sure you want to cancel ${eligibleOrders.length} selected order(s)?`)
      if (!confirmed) return
    }

    setIsBulkOperating(true)
    try {
      const results = await Promise.all(
        eligibleOrders.map(async (order) => {
          const res = await fetch('/api/orders', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderId: order.id, status: newStatus }),
          })
          return res.ok
        })
      )
      const succeeded = results.filter(Boolean).length
      const skipped = selectedOrdersList.length - eligibleOrders.length
      if (succeeded > 0) {
        toast.success(
          skipped > 0
            ? `${succeeded} order(s) updated to ${newStatus} (${skipped} skipped)`
            : `${succeeded} order(s) updated to ${newStatus}`
        )
      } else {
        toast.error('Failed to update selected orders')
      }
      setSelectedIds(new Set())
      await onRefresh()
    } catch {
      toast.error('Failed to update some orders')
    } finally {
      setIsBulkOperating(false)
    }
  }

  // Single order status or refund update
  const handleSingleStatusUpdate = async (
    orderId: string,
    updates: {
      status?: string
      paymentStatus?: string
      cancelReason?: string
      refundStatus?: string
      dispatchWarehouseId?: string
    }
  ) => {
    setUpdatingOrderId(orderId)
    try {
      const res = await fetch('/api/orders', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, ...updates }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Update failed')
      }
      toast.success(
        updates.status === 'CANCELLED'
          ? 'Order cancelled successfully'
          : updates.refundStatus === 'REQUESTED'
          ? 'Refund/return request submitted'
          : 'Order updated successfully'
      )
      await onRefresh()
    } catch (err: any) {
      toast.error(err.message || 'Failed to update order')
    } finally {
      setUpdatingOrderId(null)
    }
  }

  // Customer cancellation handler
  const handleConfirmCustomerCancellation = async () => {
    if (!activeOrder) return
    const reason =
      cancelReasonPreset === 'Other reason'
        ? cancelCustomReason.trim() || 'Other reason'
        : cancelReasonPreset

    setIsSubmittingCancel(true)
    try {
      await handleSingleStatusUpdate(activeOrder.id, {
        status: 'CANCELLED',
        cancelReason: reason,
      })
      setCancelModalOpen(false)
      setCancelCustomReason('')
    } finally {
      setIsSubmittingCancel(false)
    }
  }

  // Customer refund request handler
  const handleConfirmCustomerRefundRequest = async () => {
    if (!activeOrder) return
    const reason = `${refundReasonPreset}${
      refundCustomReason.trim() ? ': ' + refundCustomReason.trim() : ''
    }`

    setIsSubmittingRefund(true)
    try {
      await handleSingleStatusUpdate(activeOrder.id, {
        refundStatus: 'REQUESTED',
        cancelReason: reason,
      })
      setRefundModalOpen(false)
      setRefundCustomReason('')
    } finally {
      setIsSubmittingRefund(false)
    }
  }

  // Print Invoice / Slip
  const handlePrint = (order: OrderDTO) => {
    const printWindow = window.open('', '_blank', 'width=800,height=900')
    if (!printWindow) {
      toast.error('Pop-up blocked. Please allow pop-ups to print invoice.')
      return
    }

    const itemsHtml = (order.items || [])
      .map(
        (it) => {
          let subHtml = ''
          if (it.isBundle && Array.isArray(it.bundleItems) && it.bundleItems.length > 0) {
            subHtml = `<div style="margin-top: 6px; padding: 6px 10px; background: #f8fafc; border-radius: 6px; font-size: 11px; color: #334155; border: 1px dashed #cbd5e1;">
              <div style="font-weight: bold; color: #0284c7; margin-bottom: 3px;">📦 Box Pack Contents:</div>
              ${it.bundleItems.map((sub: any) => `<div>• <strong>${sub.quantity}×</strong> ${sub.name} <span style="background: #e0f2fe; padding: 1px 4px; border-radius: 3px; font-weight: bold; font-size: 10px;">${sub.variantLabel}</span> (৳${sub.unitPrice})</div>`).join('')}
            </div>`
          }
          return `
          <tr style="border-bottom: 1px solid #e2e8f0;">
            <td style="padding: 10px 8px; text-align: left; font-size: 13px;">
              <strong>${it.name}</strong>
              ${it.isBundle ? ' <span style="font-size: 10px; background: #0284c7; color: white; padding: 2px 6px; border-radius: 4px; font-weight: bold;">GP Flexi Box</span>' : ''}
              ${subHtml}
            </td>
            <td style="padding: 10px 8px; text-align: center; font-size: 13px;">${it.quantity}</td>
            <td style="padding: 10px 8px; text-align: right; font-size: 13px;">৳${it.price.toLocaleString()}</td>
            <td style="padding: 10px 8px; text-align: right; font-size: 13px; font-weight: bold;">৳${(it.price * it.quantity).toLocaleString()}</td>
          </tr>
        `
        }
      )
      .join('')

    const isHub = order.deliveryChannel === 'DELIVERY_HUB' || (typeof order.address === 'string' && order.address.includes('DELIVERY_HUB'))

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Invoice - ${order.orderNumber}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 30px; color: #1e293b; }
            .header { display: flex; justify-content: space-between; border-bottom: 2px solid #0284c7; padding-bottom: 16px; margin-bottom: 24px; }
            .logo { font-size: 24px; font-weight: 800; color: #0284c7; }
            .badge { display: inline-block; padding: 4px 10px; border-radius: 9999px; font-size: 11px; font-weight: bold; background: #e0f2fe; color: #0369a1; }
            .section { margin-bottom: 20px; font-size: 13px; }
            .grid { display: flex; justify-content: space-between; gap: 20px; margin-bottom: 24px; }
            .col { flex: 1; background: #f8fafc; padding: 16px; border-radius: 8px; }
            .col h4 { margin: 0 0 8px 0; font-size: 13px; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            th { background: #f1f5f9; padding: 10px 8px; font-size: 12px; text-transform: uppercase; color: #475569; }
            .total-row { display: flex; justify-content: flex-end; margin-top: 16px; }
            .total-table { width: 280px; font-size: 13px; }
            .total-table td { padding: 4px 8px; }
            .grand-total { font-size: 16px; font-weight: 800; color: #0284c7; border-top: 2px solid #0284c7; }
            @media print {
              body { margin: 15mm; }
              button { display: none; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="logo">ECOMMERCE STORE</div>
              <div style="font-size: 12px; color: #64748b; margin-top: 4px;">Order Packing Slip & Invoice</div>
            </div>
            <div style="text-align: right;">
              <div style="font-size: 18px; font-weight: bold; font-family: monospace;">#${order.orderNumber}</div>
              <div style="font-size: 12px; color: #64748b;">${new Date(order.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</div>
              <div style="margin-top: 6px;"><span class="badge">${order.status}</span></div>
            </div>
          </div>

          <div class="grid">
            <div class="col">
              <h4>Delivery Details</h4>
              <div style="font-weight: bold; font-size: 14px;">${order.recipientName}</div>
              <div style="margin-top: 4px;">📞 ${order.phone}</div>
              <div style="margin-top: 4px; color: #475569;">📍 ${order.address}</div>
              <div style="margin-top: 8px; font-weight: 600; color: #0369a1;">
                ${isHub ? '🏢 Hub Pickup' : '🏠 Home Delivery'}
              </div>
            </div>
            <div class="col">
              <h4>Payment & Billing</h4>
              <div>Payment Method: <strong>${order.paymentMethod}</strong></div>
              <div style="margin-top: 4px;">Payment Status: <strong>${order.paymentStatus}</strong></div>
              ${order.paymentRef ? `<div style="margin-top: 4px; font-family: monospace; font-size: 11px;">Ref: ${order.paymentRef}</div>` : ''}
              <div style="margin-top: 8px;">Customer: ${order.user?.name || order.recipientName}</div>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th style="text-align: left;">Item Description</th>
                <th style="text-align: center; width: 60px;">Qty</th>
                <th style="text-align: right; width: 100px;">Unit Price</th>
                <th style="text-align: right; width: 110px;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
          </table>

          <div class="total-row">
            <table class="total-table">
              <tr>
                <td style="color: #64748b;">Subtotal:</td>
                <td style="text-align: right;">৳${(order.subtotal || order.total - (order.shipping || 0)).toLocaleString()}</td>
              </tr>
              <tr>
                <td style="color: #64748b;">Shipping Fee:</td>
                <td style="text-align: right;">৳${(order.shipping || 0).toLocaleString()}</td>
              </tr>
              <tr class="grand-total">
                <td style="padding-top: 8px;">Grand Total:</td>
                <td style="text-align: right; padding-top: 8px;">৳${order.total.toLocaleString()}</td>
              </tr>
            </table>
          </div>

          <div style="margin-top: 40px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px dashed #cbd5e1; padding-top: 16px;">
            Thank you for shopping with us! If you have any inquiries, contact our support team.
          </div>

          <div style="text-align: center; margin-top: 24px;">
            <button onclick="window.print()" style="padding: 8px 24px; background: #0284c7; color: #fff; border: none; border-radius: 6px; font-weight: bold; cursor: pointer;">Print Invoice</button>
          </div>
        </body>
      </html>
    `)
    printWindow.document.close()
  }

  // Next / Prev order navigation inside Detail View
  const handleNavigateOrder = (direction: 'prev' | 'next') => {
    if (!activeOrder) return
    const currentIndex = filteredOrders.findIndex((o) => o.id === activeOrder.id)
    if (currentIndex === -1) return

    if (direction === 'prev' && currentIndex > 0) {
      setSelectedOrderId(filteredOrders[currentIndex - 1].id)
    } else if (direction === 'next' && currentIndex < filteredOrders.length - 1) {
      setSelectedOrderId(filteredOrders[currentIndex + 1].id)
    }
  }

  // Helper format BDT
  const formatBDT = (amount: number) => {
    return new Intl.NumberFormat('en-BD', {
      style: 'currency',
      currency: 'BDT',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)
  }

  // Get status color styles
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'DELIVERED':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300'
      case 'SHIPPED':
        return 'bg-blue-100 text-blue-800 border-blue-300'
      case 'CONFIRMED':
        return 'bg-sky-100 text-sky-800 border-sky-300'
      case 'CANCELLED':
        return 'bg-red-100 text-red-800 border-red-300'
      case 'PENDING':
      default:
        return 'bg-amber-100 text-amber-900 border-amber-300'
    }
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      {/* ─────────────────────────────────────────────────────────────
          GMAIL TOP TOOLBAR (Always visible, adapts to Selection & View)
      ───────────────────────────────────────────────────────────── */}
      <div className="border-b border-slate-200 bg-slate-50/70 p-3 sm:px-4">
        {selectedOrderId && activeOrder ? (
          /* ── DETAILED VIEW TOOLBAR ── */
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedOrderId(null)}
                className="h-8 gap-1.5 bg-white text-slate-700 hover:text-sky-600 hover:border-sky-300"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Orders</span>
              </Button>

              <div className="hidden sm:block h-4 w-px bg-slate-200" />

              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-sm text-slate-900">{activeOrder.orderNumber}</span>
                <Badge variant="outline" className={`text-xs font-semibold ${getStatusBadge(activeOrder.status)}`}>
                  {activeOrder.status}
                </Badge>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => handlePrint(activeOrder)}
                className="h-8 gap-1.5 bg-white hover:bg-slate-50 text-slate-700 text-xs"
              >
                <Printer className="w-3.5 h-3.5 text-slate-500" />
                <span className="hidden sm:inline">Print Slip</span>
              </Button>

              {/* Prev / Next order navigation */}
              <div className="flex items-center border border-slate-200 rounded-md bg-white">
                <button
                  onClick={() => handleNavigateOrder('prev')}
                  disabled={filteredOrders.findIndex((o) => o.id === activeOrder.id) <= 0}
                  className="p-1.5 text-slate-600 hover:text-slate-900 disabled:opacity-30 disabled:hover:text-slate-600 transition"
                  title="Previous Order"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="h-4 w-px bg-slate-200" />
                <button
                  onClick={() => handleNavigateOrder('next')}
                  disabled={filteredOrders.findIndex((o) => o.id === activeOrder.id) >= filteredOrders.length - 1}
                  className="p-1.5 text-slate-600 hover:text-slate-900 disabled:opacity-30 disabled:hover:text-slate-600 transition"
                  title="Next Order"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* ── LIST VIEW TOOLBAR (Gmail style) ── */
          <div className="space-y-3">
            {/* Top Row: Search & Refresh */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Search Box */}
              <div className="relative flex-1 min-w-[240px] max-w-lg">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search orders (ID, customer, phone, item, address)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-8 py-1.5 text-xs sm:text-sm bg-white border border-sky-200 hover:border-sky-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                  >
                    ×
                  </button>
                )}
              </div>

              {/* Action Toolbar buttons */}
              <div className="flex items-center gap-2">
                {/* Channel filter (Home vs Hub) */}
                <Select value={channelFilter} onValueChange={(v: any) => setChannelFilter(v)}>
                  <SelectTrigger className="w-32 h-8 text-xs bg-white border-sky-200">
                    <SelectValue placeholder="Delivery" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Delivery</SelectItem>
                    <SelectItem value="HOME">🏠 Home</SelectItem>
                    <SelectItem value="HUB">🏢 Hub Pickup</SelectItem>
                  </SelectContent>
                </Select>

                {/* Refresh */}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={onRefresh}
                  disabled={loading}
                  className="h-8 w-8 p-0 bg-white border-slate-200 text-slate-600 hover:text-sky-600 hover:border-sky-300"
                  title="Refresh Orders"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-sky-600' : ''}`} />
                </Button>
              </div>
            </div>

            {/* Bottom Row: Checkbox controls OR Selection Bulk Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80">
              <div className="flex items-center gap-3">
                {/* Master Select All Checkbox */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleToggleSelectAll}
                    disabled={filteredOrders.length === 0}
                    className="p-1 rounded hover:bg-slate-200/70 text-slate-700 transition"
                    title={allFilteredSelected ? 'Deselect all' : 'Select all'}
                  >
                    {allFilteredSelected ? (
                      <CheckSquare className="w-4 h-4 text-sky-600" />
                    ) : someFilteredSelected ? (
                      <MinusSquare className="w-4 h-4 text-sky-600" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400" />
                    )}
                  </button>

                  <span className="text-xs text-slate-600 font-medium">
                    {selectedIds.size > 0 ? (
                      <span className="font-semibold text-sky-700">{selectedIds.size} selected</span>
                    ) : (
                      <span>Select All</span>
                    )}
                  </span>
                </div>

                {/* Bulk Actions when items are selected */}
                {selectedIds.size > 0 && isStaff && (() => {
                  const selectedOrdersList = orders.filter((o) => selectedIds.has(o.id))
                  const canBulkConfirm = selectedOrdersList.some((o) => o.status === 'PENDING')
                  const canBulkShip = selectedOrdersList.some((o) => o.status === 'CONFIRMED')
                  const canBulkDeliver = selectedOrdersList.some((o) => o.status === 'SHIPPED')
                  return (
                    <div className="flex items-center gap-1.5 flex-wrap pl-2 border-l border-slate-300 animate-fadeIn">
                      <Button
                        size="sm"
                        onClick={() => handleBulkStatusUpdate('CONFIRMED')}
                        disabled={isBulkOperating || !canBulkConfirm}
                        title={canBulkConfirm ? 'Confirm selected pending orders' : 'Only pending orders can be confirmed'}
                        className="h-7 text-xs px-2.5 bg-sky-600 hover:bg-sky-700 disabled:opacity-45 text-white gap-1"
                      >
                        {isBulkOperating ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3 h-3" />}
                        <span>Confirm</span>
                      </Button>

                      <Button
                        size="sm"
                        onClick={() => handleBulkStatusUpdate('SHIPPED')}
                        disabled={isBulkOperating || !canBulkShip}
                        title={canBulkShip ? 'Ship selected confirmed orders' : 'Order must be confirmed before shipping'}
                        className="h-7 text-xs px-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-45 text-white gap-1"
                      >
                        <Truck className="w-3 h-3" />
                        <span>Ship</span>
                      </Button>

                      <Button
                        size="sm"
                        onClick={() => handleBulkStatusUpdate('DELIVERED')}
                        disabled={isBulkOperating || !canBulkDeliver}
                        title={canBulkDeliver ? 'Deliver selected shipped orders' : 'Only shipped orders can be marked as delivered'}
                        className="h-7 text-xs px-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 text-white gap-1"
                      >
                        <PackageCheck className="w-3 h-3" />
                        <span>Deliver</span>
                      </Button>

                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setSelectedIds(new Set())}
                        className="h-7 text-xs px-2 text-slate-500 hover:text-slate-700"
                      >
                        Deselect
                      </Button>
                    </div>
                  )
                })()}
              </div>

              {/* Status Tabs (Gmail-style pills) */}
              <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 scrollbar-none text-xs">
                {(
                  [
                    { id: 'ALL' as const, label: 'All', count: counts.ALL, dot: undefined },
                    { id: 'PENDING' as const, label: 'Pending', count: counts.PENDING, dot: 'bg-amber-500' },
                    { id: 'CONFIRMED' as const, label: 'Confirmed', count: counts.CONFIRMED, dot: 'bg-sky-500' },
                    { id: 'SHIPPED' as const, label: 'Shipped', count: counts.SHIPPED, dot: 'bg-blue-500' },
                    { id: 'DELIVERED' as const, label: 'Delivered', count: counts.DELIVERED, dot: 'bg-emerald-500' },
                    { id: 'CANCELLED' as const, label: 'Cancelled', count: counts.CANCELLED, dot: 'bg-red-400' },
                  ]
                ).map((tab) => {
                  const isActive = activeTab === tab.id
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-all flex items-center gap-1.5 ${
                        isActive
                          ? 'bg-sky-600 text-white shadow-xs font-semibold'
                          : 'text-slate-600 hover:bg-slate-200/60'
                      }`}
                    >
                      {tab.dot && !isActive && <span className={`w-1.5 h-1.5 rounded-full ${tab.dot}`} />}
                      <span>{tab.label}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                          isActive ? 'bg-sky-700/80 text-white' : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ─────────────────────────────────────────────────────────────
          BODY: LIST VIEW OR DETAIL VIEW
      ───────────────────────────────────────────────────────────── */}
      {selectedOrderId && activeOrder ? (
        /* ══════════════════════════════════════════════════════════════
            GMAIL DETAIL VIEW (Full Master-Detail Inspection)
        ══════════════════════════════════════════════════════════════ */
        <div className="p-4 sm:p-6 space-y-6">
          {/* Quick Staff Status Controller Banner */}
          {isStaff && (
            <div className="bg-sky-50/70 border border-sky-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-sky-100 flex items-center justify-center text-sky-700 font-bold shrink-0">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-sky-950 uppercase tracking-wide">Fulfillment & Status Controls</h4>
                  <p className="text-xs text-sky-800">Change order progression or mark payment verification</p>
                </div>
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-slate-600">Order:</span>
                  <Select
                    defaultValue={activeOrder.status}
                    value={activeOrder.status}
                    disabled={updatingOrderId === activeOrder.id}
                    onValueChange={(val) => handleSingleStatusUpdate(activeOrder.id, { status: val })}
                  >
                    <SelectTrigger className="w-32 h-8 text-xs bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PENDING" disabled={activeOrder.status !== 'PENDING'}>
                        Pending
                      </SelectItem>
                      <SelectItem value="CONFIRMED" disabled={activeOrder.status !== 'PENDING'}>
                        Confirmed
                      </SelectItem>
                      <SelectItem value="SHIPPED" disabled={activeOrder.status !== 'CONFIRMED'}>
                        Shipped
                      </SelectItem>
                      <SelectItem value="DELIVERED" disabled={activeOrder.status !== 'SHIPPED'}>
                        Delivered
                      </SelectItem>
                      <SelectItem
                        value="CANCELLED"
                        disabled={activeOrder.status === 'DELIVERED' || activeOrder.status === 'CANCELLED'}
                      >
                        Cancelled
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-slate-600">Payment:</span>
                  <Select
                    defaultValue={activeOrder.paymentStatus}
                    value={activeOrder.paymentStatus}
                    disabled={updatingOrderId === activeOrder.id}
                    onValueChange={(val) => handleSingleStatusUpdate(activeOrder.id, { paymentStatus: val })}
                  >
                    <SelectTrigger className="w-30 h-8 text-xs bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="UNPAID">Unpaid</SelectItem>
                      <SelectItem value="PAID">Paid</SelectItem>
                      <SelectItem value="FAILED">Failed</SelectItem>
                      <SelectItem value="REFUNDED">Refunded</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {warehouses.length > 0 && ['PENDING', 'CONFIRMED'].includes(activeOrder.status) && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-slate-600">Send From:</span>
                    <Select
                      value={(activeOrder.items?.[0] as any)?.warehouseId || ''}
                      disabled={updatingOrderId === activeOrder.id}
                      onValueChange={(val) =>
                        handleSingleStatusUpdate(activeOrder.id, { dispatchWarehouseId: val })
                      }
                    >
                      <SelectTrigger className="w-40 h-8 text-xs bg-white">
                        <SelectValue placeholder="Select Hub/WH" />
                      </SelectTrigger>
                      <SelectContent>
                        {warehouses.map((w) => (
                          <SelectItem key={w.id} value={w.id}>
                            {w.name} ({w.code})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {updatingOrderId === activeOrder.id && (
                  <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
                )}
              </div>
            </div>
          )}

          {/* ── STAFF REFUND REQUEST REVIEW BANNER ── */}
          {isStaff && activeOrder.refundStatus === 'REQUESTED' && (
            <div className="bg-amber-50 border-2 border-amber-300 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
              <div className="space-y-1">
                <div className="flex items-center gap-2 font-bold text-amber-950 text-sm">
                  <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
                  <span>Customer Requested Refund / Return</span>
                </div>
                <p className="text-xs text-amber-900">
                  <span className="font-semibold">Reason stated:</span> {activeOrder.cancelReason || 'Customer requested refund'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={() =>
                    handleSingleStatusUpdate(activeOrder.id, {
                      paymentStatus: 'REFUNDED',
                      refundStatus: 'REFUNDED',
                    })
                  }
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-8"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                  Approve Refund ({formatBDT(activeOrder.total)})
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    handleSingleStatusUpdate(activeOrder.id, {
                      refundStatus: 'REJECTED',
                    })
                  }
                  className="border-red-300 text-red-600 hover:bg-red-50 text-xs h-8"
                >
                  Reject Request
                </Button>
              </div>
            </div>
          )}

          {/* ── CUSTOMER PENDING CANCELLATION BANNER (Before Confirmation) ── */}
          {!isStaff && activeOrder.status === 'PENDING' && (
            <div className="bg-amber-50/90 border border-amber-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-600" />
                  <h4 className="text-xs font-bold text-amber-900 uppercase">Order Awaiting Confirmation</h4>
                </div>
                <p className="text-xs text-amber-800">
                  Your order has not been packed or confirmed yet. You can cancel this order now if you wish.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCancelModalOpen(true)}
                className="border-red-300 text-red-600 hover:bg-red-50 hover:text-red-700 h-8 text-xs font-semibold gap-1.5"
              >
                <XCircle className="w-4 h-4" />
                <span>Cancel Order</span>
              </Button>
            </div>
          )}

          {/* ── CANCELLED ORDER DETAILS BANNER ── */}
          {activeOrder.status === 'CANCELLED' && (
            <div className="bg-red-50/90 border border-red-200 rounded-xl p-4 space-y-2">
              <div className="flex items-center gap-2 text-red-900 font-bold text-sm">
                <XCircle className="w-5 h-5 text-red-600" />
                <span>Order Cancelled</span>
              </div>
              {activeOrder.cancelReason && (
                <p className="text-xs text-red-800">
                  <span className="font-semibold">Reason:</span> {activeOrder.cancelReason}
                </p>
              )}
              {activeOrder.paymentStatus === 'REFUNDED' ? (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-emerald-100 border border-emerald-300 text-emerald-800 text-xs font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Refund of {formatBDT(activeOrder.total)} has been processed to your original payment method</span>
                </div>
              ) : activeOrder.paymentMethod === 'COD' ? (
                <p className="text-xs text-slate-500">
                  This was a Cash on Delivery (COD) order. No payment was charged.
                </p>
              ) : null}
            </div>
          )}

          {/* ── CUSTOMER DELIVERED & RETURN/REFUND BANNER ── */}
          {!isStaff && activeOrder.status === 'DELIVERED' && (
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <PackageCheck className="w-4 h-4 text-emerald-600" />
                  <h4 className="text-xs font-bold text-emerald-900 uppercase">Product Delivered</h4>
                </div>
                <p className="text-xs text-emerald-800">
                  Received your package? If there is any defect or issue with your product, you can request a refund or return.
                </p>
              </div>

              {activeOrder.refundStatus === 'REQUESTED' ? (
                <Badge variant="outline" className="bg-amber-100 text-amber-900 border-amber-300 font-bold text-xs py-1 px-3">
                  ⏳ Return / Refund Requested (Under Review)
                </Badge>
              ) : activeOrder.refundStatus === 'REFUNDED' ? (
                <Badge variant="outline" className="bg-emerald-100 text-emerald-900 border-emerald-300 font-bold text-xs py-1 px-3">
                  ✅ Refund Completed
                </Badge>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setRefundModalOpen(true)}
                  className="border-sky-300 text-sky-700 hover:bg-sky-50 h-8 text-xs font-semibold gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Request Return / Refund</span>
                </Button>
              )}
            </div>
          )}

          {/* Stepper Timeline (Amazon/Daraz style fulfillment progress) */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50">
            {activeOrder.status === 'CANCELLED' ? (
              <div className="flex items-center gap-2 text-red-700 bg-red-50 p-3 rounded-lg border border-red-200 text-sm font-semibold">
                <XCircle className="w-5 h-5 text-red-500" />
                <span>This order was cancelled. No further fulfillment actions are required.</span>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wide">Fulfillment Progress</h5>
                  <span className="text-xs text-slate-500 font-mono">
                    Placed: {new Date(activeOrder.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                </div>
                {(() => {
                  const steps = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED']
                  const labels: Record<string, string> = {
                    PENDING: 'Order Placed',
                    CONFIRMED: 'Confirmed',
                    SHIPPED: 'On the Way',
                    DELIVERED: 'Delivered',
                  }
                  const currentIdx = steps.indexOf(activeOrder.status)
                  return (
                    <div className="flex items-center justify-between pt-2">
                      {steps.map((st, idx) => {
                        const isDone = idx < currentIdx
                        const isCurrent = idx === currentIdx
                        return (
                          <div key={st} className="flex-1 flex items-center last:flex-none">
                            <div className="flex flex-col items-center">
                              <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all border-2 ${
                                  isDone
                                    ? 'bg-emerald-600 border-emerald-600 text-white'
                                    : isCurrent
                                    ? 'bg-sky-600 border-sky-600 text-white ring-4 ring-sky-100 shadow-sm'
                                    : 'bg-white border-slate-300 text-slate-400'
                                }`}
                              >
                                {isDone ? '✓' : idx + 1}
                              </div>
                              <span
                                className={`text-[10px] sm:text-xs mt-1.5 font-semibold text-center whitespace-nowrap ${
                                  isCurrent ? 'text-sky-700 font-bold' : isDone ? 'text-emerald-700' : 'text-slate-400'
                                }`}
                              >
                                {labels[st]}
                              </span>
                            </div>
                            {idx < steps.length - 1 && (
                              <div
                                className={`flex-1 h-1 mx-2 mb-4 rounded ${
                                  idx < currentIdx ? 'bg-emerald-500' : 'bg-slate-200'
                                }`}
                              />
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )
                })()}
              </div>
            )}
          </div>

          {/* 3-Column Info Cards (Customer, Shipping, Payment) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Recipient & Shipping */}
            <div className="p-4 border border-slate-200 rounded-xl bg-white space-y-2">
              <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm pb-1 border-b border-slate-100">
                <MapPin className="w-4 h-4 text-sky-600" />
                <span>Delivery & Shipping</span>
              </div>
              <div className="space-y-1 text-xs text-slate-600">
                <div className="font-bold text-slate-900 text-sm">{activeOrder.recipientName}</div>
                <div className="flex items-center gap-1.5 text-sky-700 font-semibold">
                  <Phone className="w-3.5 h-3.5" />
                  <a href={`tel:${activeOrder.phone}`} className="hover:underline">
                    {activeOrder.phone}
                  </a>
                </div>
                <p className="text-slate-600 pt-1 leading-relaxed">{activeOrder.address}</p>
                <div className="pt-2">
                  {activeOrder.deliveryChannel === 'DELIVERY_HUB' ||
                  (typeof activeOrder.address === 'string' && activeOrder.address.includes('DELIVERY_HUB')) ? (
                    <Badge variant="outline" className="bg-emerald-50 text-emerald-800 border-emerald-300 font-semibold text-[11px] gap-1">
                      <Building2 className="w-3 h-3" />
                      <span>Delivery Hub Pickup</span>
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="bg-sky-50 text-sky-800 border-sky-300 font-semibold text-[11px] gap-1">
                      <HomeIcon className="w-3 h-3" />
                      <span>Home Delivery</span>
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            {/* Payment Details */}
            <div className="p-4 border border-slate-200 rounded-xl bg-white space-y-2">
              <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm pb-1 border-b border-slate-100">
                <CreditCard className="w-4 h-4 text-emerald-600" />
                <span>Payment & Invoicing</span>
              </div>
              <div className="space-y-1.5 text-xs text-slate-600">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Method:</span>
                  <span className="font-bold text-slate-900">{activeOrder.paymentMethod}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Payment Status:</span>
                  <Badge
                    variant="outline"
                    className={`text-[10px] font-bold ${
                      activeOrder.paymentStatus === 'PAID'
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                        : 'bg-amber-100 text-amber-800 border-amber-300'
                    }`}
                  >
                    {activeOrder.paymentStatus}
                  </Badge>
                </div>
                {activeOrder.paymentRef && (
                  <div className="flex justify-between items-center text-[11px]">
                    <span className="text-slate-500">Transaction ID:</span>
                    <span className="font-mono font-semibold text-slate-700">{activeOrder.paymentRef}</span>
                  </div>
                )}
                <div className="border-t border-slate-100 pt-2 space-y-1">
                  <div className="flex justify-between text-slate-500">
                    <span>Subtotal:</span>
                    <span>{formatBDT(activeOrder.subtotal || activeOrder.total - (activeOrder.shipping || 0))}</span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Shipping Fee:</span>
                    <span>{formatBDT(activeOrder.shipping || 0)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-sm text-sky-900 pt-1 border-t border-slate-100">
                    <span>Total Amount:</span>
                    <span className="text-sky-700">{formatBDT(activeOrder.total)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Customer Account Info */}
            <div className="p-4 border border-slate-200 rounded-xl bg-white space-y-2">
              <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm pb-1 border-b border-slate-100">
                <UserIcon className="w-4 h-4 text-indigo-600" />
                <span>Customer Account</span>
              </div>
              <div className="space-y-1.5 text-xs text-slate-600">
                <div className="font-semibold text-slate-900 text-sm">
                  {activeOrder.user?.name || activeOrder.recipientName}
                </div>
                {activeOrder.user?.email && (
                  <div className="text-slate-500 truncate">
                    ✉️ {activeOrder.user.email}
                  </div>
                )}
                {activeOrder.user?.phone && (
                  <div className="text-slate-500">
                    📞 {activeOrder.user.phone}
                  </div>
                )}
                <div className="pt-2 text-[11px] text-slate-400">
                  Order registered on {new Date(activeOrder.createdAt).toLocaleString('en-GB', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Ordered Items Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
            <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 font-bold text-xs text-slate-700 uppercase tracking-wide flex justify-between items-center">
              <span>Ordered Items ({activeOrder.items?.length || 0})</span>
              <span className="text-sky-700 font-mono">{formatBDT(activeOrder.total)}</span>
            </div>
            <div className="divide-y divide-slate-100">
              {(activeOrder.items || []).map((item) => (
                <div key={item.id} className="p-3 sm:p-4 space-y-2 hover:bg-slate-50/50">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={item.image || 'https://placehold.co/100x100?text=Product'}
                        alt={item.name}
                        className="w-12 h-12 object-cover rounded-lg border border-slate-200 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {item.isBundle && (
                            <span className="text-[9px] font-extrabold bg-sky-100 text-sky-800 px-1.5 py-0.2 rounded border border-sky-200">
                              GP Flexi Box
                            </span>
                          )}
                          <div className="text-xs sm:text-sm font-semibold text-slate-900 line-clamp-1">
                            {item.name}
                          </div>
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          Unit Price: <span className="font-medium text-slate-700">{formatBDT(item.price)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-xs text-slate-500">
                        Qty: <span className="font-bold text-slate-800">×{item.quantity}</span>
                      </div>
                      <div className="text-xs sm:text-sm font-bold text-slate-900 mt-0.5">
                        {formatBDT(item.price * item.quantity)}
                      </div>
                    </div>
                  </div>

                  {/* Warehouse Packing Checklist for Custom Package */}
                  {item.isBundle && item.bundleItems && Array.isArray(item.bundleItems) && (
                    <div className="mt-1 p-2.5 bg-sky-50/50 rounded-xl border border-sky-100 space-y-1.5">
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-sky-800 flex items-center gap-1">
                        <Package className="h-3 w-3 text-sky-600" />
                        <span>Warehouse Packing Checklist ({item.bundleItems.length} items to pick):</span>
                      </div>
                      <div className="space-y-1 pl-1">
                        {item.bundleItems.map((sub: any, idx: number) => (
                          <div key={idx} className="flex items-center justify-between text-xs text-slate-700">
                            <span className="flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
                              <strong className="text-slate-900">{sub.quantity}×</strong> {sub.name}
                              <span className="bg-sky-100 text-sky-800 font-extrabold text-[10px] px-1.5 py-0.2 rounded">
                                {sub.variantLabel}
                              </span>
                            </span>
                            <span className="text-slate-500 text-[11px]">৳{sub.unitPrice * sub.quantity}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* ══════════════════════════════════════════════════════════════
            GMAIL ORDER LIST (Inbox Rows)
        ══════════════════════════════════════════════════════════════ */
        <div>
          {loading ? (
            <div className="py-20 text-center space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-sky-600 mx-auto" />
              <p className="text-xs text-slate-500 font-medium">Loading orders inbox...</p>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="py-20 text-center space-y-3">
              <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mx-auto">
                <ShoppingCart className="w-7 h-7" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">No orders found</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {searchQuery || activeTab !== 'ALL' || channelFilter !== 'ALL'
                  ? 'No orders match your filter criteria. Try clearing search or selecting All tabs.'
                  : 'There are no customer orders recorded in the system yet.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredOrders.map((order) => {
                const isSelected = selectedIds.has(order.id)
                const isPending = order.status === 'PENDING'
                const isHub = order.deliveryChannel === 'DELIVERY_HUB' || (typeof order.address === 'string' && order.address.includes('DELIVERY_HUB'))
                const firstItem = order.items?.[0]
                const totalItemCount = (order.items || []).reduce((sum, it) => sum + (it.quantity || 1), 0)

                return (
                  <div
                    key={order.id}
                    onClick={() => setSelectedOrderId(order.id)}
                    className={`group flex items-center gap-2 sm:gap-3.5 px-3 sm:px-4 py-2.5 sm:py-3 transition-colors duration-150 cursor-pointer select-none ${
                      isSelected
                        ? 'bg-sky-50/90 hover:bg-sky-100/70'
                        : isPending
                        ? 'bg-amber-50/30 hover:bg-slate-50/90 font-medium'
                        : 'bg-white hover:bg-slate-50/90'
                    }`}
                  >
                    {/* Checkbox (Clicking toggles selection without opening detail) */}
                    <div
                      onClick={(e) => handleToggleSelectOne(order.id, e)}
                      className="p-1 rounded hover:bg-slate-200/60 text-slate-400 group-hover:text-slate-600 transition shrink-0"
                    >
                      {isSelected ? (
                        <CheckSquare className="w-4 h-4 text-sky-600" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </div>

                    {/* Sender / Customer Info */}
                    <div className="w-32 sm:w-44 shrink-0 min-w-0">
                      <div className={`text-xs truncate ${isPending ? 'font-bold text-slate-900' : 'text-slate-800'}`}>
                        {order.recipientName || order.user?.name || 'Customer'}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono truncate">
                        {order.phone}
                      </div>
                    </div>

                    {/* Middle: Order #, Thumbnail & Items Snippet (Like Gmail Email snippet) */}
                    <div className="flex-1 min-w-0 flex items-center gap-2.5">
                      <span className="font-mono text-xs font-semibold text-slate-700 shrink-0">
                        #{order.orderNumber}
                      </span>

                      {/* Primary Item Thumbnail */}
                      {firstItem && (
                        <img
                          src={firstItem.image || 'https://placehold.co/60x60?text=Item'}
                          alt={firstItem.name}
                          className="w-6 h-6 object-cover rounded border border-slate-200 shrink-0 hidden xs:block"
                        />
                      )}

                      {/* Items description snippet */}
                      <span className="text-xs text-slate-600 truncate hidden md:inline">
                        {firstItem?.name || 'Product item'}
                        {order.items && order.items.length > 1 && (
                          <span className="text-slate-400 ml-1">+{order.items.length - 1} more</span>
                        )}
                        <span className="text-slate-400 mx-1">·</span>
                        <span className="text-slate-500">{order.address}</span>
                      </span>

                      {/* Channel Badge */}
                      {isHub ? (
                        <span className="hidden lg:inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded shrink-0">
                          <Building2 className="w-2.5 h-2.5" />
                          Hub
                        </span>
                      ) : (
                        <span className="hidden lg:inline-flex items-center gap-0.5 text-[10px] font-semibold text-sky-800 bg-sky-50 border border-sky-200 px-1.5 py-0.2 rounded shrink-0">
                          <HomeIcon className="w-2.5 h-2.5" />
                          Home
                        </span>
                      )}
                    </div>

                    {/* Status & Payment Badges */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      {order.refundStatus === 'REQUESTED' && (
                        <Badge
                          variant="outline"
                          className="text-[10px] font-bold bg-amber-100 text-amber-900 border-amber-300 hidden sm:inline-flex"
                        >
                          Refund Req.
                        </Badge>
                      )}

                      <Badge
                        variant="outline"
                        className={`text-[10px] font-semibold hidden sm:inline-flex ${getStatusBadge(order.status)}`}
                      >
                        {order.status}
                      </Badge>

                      <Badge
                        variant="outline"
                        className={`text-[10px] font-medium hidden md:inline-flex ${
                          order.paymentStatus === 'PAID'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {order.paymentMethod}
                      </Badge>
                    </div>

                    {/* Total Amount in BDT */}
                    <div className="w-20 sm:w-24 text-right shrink-0">
                      <span className={`text-xs sm:text-sm font-bold ${isPending ? 'text-sky-700 font-extrabold' : 'text-slate-900'}`}>
                        {formatBDT(order.total)}
                      </span>
                    </div>

                    {/* Date / Time */}
                    <div className="w-16 sm:w-24 text-right shrink-0 text-[10px] sm:text-[11px] text-slate-400 font-mono truncate">
                      {new Date(order.createdAt).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL 1: CANCEL ORDER (Before Confirmation)
      ───────────────────────────────────────────────────────────── */}
      <Dialog open={cancelModalOpen} onOpenChange={setCancelModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600 text-base">
              <XCircle className="w-5 h-5" />
              <span>Cancel Order #{activeOrder?.orderNumber}</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Please let us know why you are cancelling this order.
            </DialogDescription>
          </DialogHeader>

          {activeOrder && (
            <div className="space-y-4 py-2">
              {/* Payment & Refund Explanation */}
              <div className="rounded-lg p-3 text-xs bg-slate-50 border border-slate-200 space-y-1">
                {activeOrder.paymentMethod === 'COD' ? (
                  <p className="text-slate-700">
                    💵 <strong>Cash on Delivery:</strong> No upfront payment was taken. Cancelling will immediately void this order and restock the items.
                  </p>
                ) : (
                  <p className="text-slate-700">
                    💳 <strong>Paid Online ({activeOrder.paymentMethod}):</strong> A refund of{' '}
                    <span className="font-bold text-sky-700">{formatBDT(activeOrder.total)}</span> will be initiated and credited back to your account within 2-5 business days.
                  </p>
                )}
              </div>

              {/* Cancellation Reason Dropdown */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700">Reason for Cancellation</Label>
                <Select
                  value={cancelReasonPreset}
                  onValueChange={setCancelReasonPreset}
                >
                  <SelectTrigger className="w-full text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Ordered by mistake">Ordered by mistake</SelectItem>
                    <SelectItem value="Found cheaper elsewhere">Found cheaper / better price elsewhere</SelectItem>
                    <SelectItem value="Delivery time too long">Delivery time is too long</SelectItem>
                    <SelectItem value="Want to change delivery address or phone">Want to change delivery address or phone</SelectItem>
                    <SelectItem value="Want to change products or quantity">Want to change products or quantity</SelectItem>
                    <SelectItem value="Other reason">Other reason</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Optional Custom Reason */}
              {cancelReasonPreset === 'Other reason' && (
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700">Please specify details</Label>
                  <Textarea
                    placeholder="Describe why you want to cancel..."
                    value={cancelCustomReason}
                    onChange={(e) => setCancelCustomReason(e.target.value)}
                    rows={3}
                    className="text-xs"
                  />
                </div>
              )}
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCancelModalOpen(false)}
              disabled={isSubmittingCancel}
              className="text-xs"
            >
              Keep Order
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleConfirmCustomerCancellation}
              disabled={isSubmittingCancel}
              className="bg-red-600 hover:bg-red-700 text-white text-xs gap-1.5"
            >
              {isSubmittingCancel ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Cancelling...</span>
                </>
              ) : (
                <>
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Confirm Cancellation</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─────────────────────────────────────────────────────────────
          MODAL 2: RETURN & REFUND REQUEST (Delivered Orders)
      ───────────────────────────────────────────────────────────── */}
      <Dialog open={refundModalOpen} onOpenChange={setRefundModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-sky-700 text-base">
              <RotateCcw className="w-5 h-5" />
              <span>Request Return & Refund</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Submit a refund or replacement claim for Order #{activeOrder?.orderNumber}.
            </DialogDescription>
          </DialogHeader>

          {activeOrder && (
            <div className="space-y-4 py-2">
              <div className="rounded-lg p-3 text-xs bg-sky-50 border border-sky-100 text-sky-900 space-y-1">
                <p>
                  🛡️ <strong>Customer Buyer Protection:</strong> All products are covered under warranty for damage, defect, or wrong shipment.
                </p>
                <p className="font-semibold text-slate-700 pt-1">
                  Refund Amount: {formatBDT(activeOrder.total)}
                </p>
              </div>

              {/* Issue Selection */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700">Issue with product</Label>
                <Select
                  value={refundReasonPreset}
                  onValueChange={setRefundReasonPreset}
                >
                  <SelectTrigger className="w-full text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Damaged or defective item">Damaged or defective item received</SelectItem>
                    <SelectItem value="Wrong item delivered">Wrong item delivered</SelectItem>
                    <SelectItem value="Missing accessories or parts">Missing accessories or parts</SelectItem>
                    <SelectItem value="Does not match website description">Does not match website description</SelectItem>
                    <SelectItem value="Quality not as expected">Quality not as expected</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Additional Notes */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700">Additional Details / Notes</Label>
                <Textarea
                  placeholder="Explain the problem in detail (e.g., package condition, defect description)..."
                  value={refundCustomReason}
                  onChange={(e) => setRefundCustomReason(e.target.value)}
                  rows={3}
                  className="text-xs"
                />
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setRefundModalOpen(false)}
              disabled={isSubmittingRefund}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleConfirmCustomerRefundRequest}
              disabled={isSubmittingRefund}
              className="bg-sky-600 hover:bg-sky-700 text-white text-xs gap-1.5"
            >
              {isSubmittingRefund ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Submit Refund Request</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
