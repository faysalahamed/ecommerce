'use client'

import React, { useEffect, useState } from 'react'
import {
  BarChart3,
  Calendar,
  Download,
  Loader2,
  PackageCheck,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

type ReportPeriod = 'daily' | 'weekly' | 'monthly' | 'custom'

interface ReportData {
  period: string
  rangeStart: string
  rangeEnd: string
  summary: {
    totalOrders: number
    activeOrdersCount: number
    totalRevenue: number
    totalItemsSold: number
    averageOrderValue: number
    posOrdersCount: number
    onlineOrdersCount: number
  }
  statusBreakdown: Record<string, number>
  paymentBreakdown: Record<string, { count: number; amount: number }>
  timeline: { label: string; orders: number; revenue: number; items: number }[]
  orders: {
    id: string
    orderNumber: string
    createdAt: string
    recipientName: string
    phone: string
    status: string
    paymentMethod: string
    paymentStatus: string
    itemCount: number
    amount: number
    isPos: boolean
  }[]
}

export function SellerOrderReport() {
  const todayStr = new Date().toISOString().slice(0, 10)
  const monthStartStr = new Date(
    new Date().getFullYear(),
    new Date().getMonth(),
    1
  )
    .toISOString()
    .slice(0, 10)

  const [period, setPeriod] = useState<ReportPeriod>('monthly')
  const [fromDate, setFromDate] = useState(monthStartStr)
  const [toDate, setToDate] = useState(todayStr)
  const [loading, setLoading] = useState(true)
  const [report, setReport] = useState<ReportData | null>(null)

  const fetchReport = async (
    targetPeriod: ReportPeriod = period,
    from = fromDate,
    to = toDate
  ) => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ period: targetPeriod })
      if (targetPeriod === 'custom') {
        if (from) params.set('from', from)
        if (to) params.set('to', to)
      }
      const res = await fetch(`/api/orders/report?${params.toString()}`)
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Failed to load order report')
      setReport(data)
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to load report')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchReport(period, fromDate, toDate)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period])

  const handleExportCsv = () => {
    if (!report || report.orders.length === 0) {
      toast.error('No orders in this range to export')
      return
    }
    const headers = [
      'Order Number',
      'Date',
      'Channel',
      'Customer',
      'Phone',
      'Items',
      'Payment Method',
      'Payment Status',
      'Order Status',
      'Amount (BDT)',
    ]
    const rows = report.orders.map((o) => [
      o.orderNumber,
      new Date(o.createdAt).toLocaleString(),
      o.isPos ? 'POS' : 'Online',
      `"${(o.recipientName || '').replace(/"/g, '""')}"`,
      o.phone || '',
      String(o.itemCount),
      o.paymentMethod,
      o.paymentStatus,
      o.status,
      String(o.amount),
    ])
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `order-report-${period}-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-4">
      {/* Filter Bar */}
      <Card className="p-4 bg-white border border-gray-200 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-sm text-gray-900 flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-sky-600" />
              Order &amp; Sales Report
            </h3>
            <p className="text-xs text-gray-500">
              View daily, weekly, monthly, or custom date-range performance
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            disabled={!report || report.orders.length === 0}
            className="h-8 text-xs self-start sm:self-auto"
          >
            <Download className="h-3.5 w-3.5 mr-1.5" /> Export CSV
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'daily', label: 'Daily (Today)' },
              { id: 'weekly', label: 'Weekly (7 Days)' },
              { id: 'monthly', label: 'Monthly (This Month)' },
              { id: 'custom', label: 'Custom Date Range' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPeriod(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                period === tab.id
                  ? 'bg-sky-600 text-white shadow-2xs'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {tab.label}
            </button>
          ))}

          {period === 'custom' && (
            <div className="flex flex-wrap items-center gap-2 ml-auto">
              <div className="flex items-center gap-1.5 text-xs">
                <Calendar className="h-3.5 w-3.5 text-gray-400" />
                <Input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="h-8 text-xs w-36"
                />
                <span className="text-gray-400">to</span>
                <Input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="h-8 text-xs w-36"
                />
              </div>
              <Button
                type="button"
                size="sm"
                onClick={() => fetchReport('custom', fromDate, toDate)}
                disabled={loading}
                className="h-8 text-xs bg-sky-600 hover:bg-sky-700 text-white"
              >
                Apply
              </Button>
            </div>
          )}
        </div>
      </Card>

      {loading ? (
        <Card className="p-10 bg-white border border-gray-200 flex items-center justify-center text-xs text-gray-500">
          <Loader2 className="h-4 w-4 animate-spin mr-2 text-sky-600" />
          Generating report...
        </Card>
      ) : report ? (
        <>
          {/* KPI Summary */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Card className="p-4 bg-white border border-gray-200 shadow-xs">
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span>Total Revenue</span>
                <TrendingUp className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="text-xl font-black text-gray-900 mt-1">
                ৳{report.summary.totalRevenue.toLocaleString()}
              </div>
              <div className="text-[11px] text-gray-400 mt-0.5">
                Excludes cancelled orders
              </div>
            </Card>

            <Card className="p-4 bg-white border border-gray-200 shadow-xs">
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span>Active Orders</span>
                <ShoppingBag className="h-4 w-4 text-sky-600" />
              </div>
              <div className="text-xl font-black text-gray-900 mt-1">
                {report.summary.activeOrdersCount}
              </div>
              <div className="text-[11px] text-gray-400 mt-0.5">
                Online: {report.summary.onlineOrdersCount} • POS:{' '}
                {report.summary.posOrdersCount}
              </div>
            </Card>

            <Card className="p-4 bg-white border border-gray-200 shadow-xs">
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span>Items Sold</span>
                <PackageCheck className="h-4 w-4 text-purple-600" />
              </div>
              <div className="text-xl font-black text-gray-900 mt-1">
                {report.summary.totalItemsSold}
              </div>
              <div className="text-[11px] text-gray-400 mt-0.5">
                Total units across active orders
              </div>
            </Card>

            <Card className="p-4 bg-white border border-gray-200 shadow-xs">
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span>Avg. Order Value</span>
                <BarChart3 className="h-4 w-4 text-amber-600" />
              </div>
              <div className="text-xl font-black text-gray-900 mt-1">
                ৳{report.summary.averageOrderValue.toLocaleString()}
              </div>
              <div className="text-[11px] text-gray-400 mt-0.5">
                Cancelled: {report.statusBreakdown.CANCELLED || 0}
              </div>
            </Card>
          </div>

          {/* Status & Payment Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Card className="p-4 bg-white border border-gray-200 shadow-xs space-y-2">
              <div className="text-xs font-bold text-gray-800">Order Status Breakdown</div>
              <div className="flex flex-wrap gap-2">
                {Object.entries(report.statusBreakdown).map(([st, cnt]) => (
                  <Badge key={st} variant="secondary" className="text-xs px-2.5 py-1">
                    {st}: <strong className="ml-1">{cnt}</strong>
                  </Badge>
                ))}
              </div>
            </Card>
            <Card className="p-4 bg-white border border-gray-200 shadow-xs space-y-2">
              <div className="text-xs font-bold text-gray-800">Payment Method Breakdown</div>
              <div className="flex flex-wrap gap-2">
                {Object.keys(report.paymentBreakdown).length === 0 ? (
                  <span className="text-xs text-gray-400">No active payments in range</span>
                ) : (
                  Object.entries(report.paymentBreakdown).map(([pm, info]) => (
                    <Badge key={pm} variant="secondary" className="text-xs px-2.5 py-1">
                      {pm}: <strong className="mx-1">{info.count}</strong> (৳
                      {info.amount.toLocaleString()})
                    </Badge>
                  ))
                )}
              </div>
            </Card>
          </div>

          {/* Daily Timeline */}
          {report.timeline.length > 0 && (
            <Card className="p-4 bg-white border border-gray-200 shadow-xs space-y-2">
              <div className="text-xs font-bold text-gray-800">Daily Breakdown</div>
              <div className="overflow-x-auto max-h-56">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Orders</TableHead>
                      <TableHead>Items Sold</TableHead>
                      <TableHead className="text-right">Revenue</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {report.timeline.map((row) => (
                      <TableRow key={row.label}>
                        <TableCell className="text-xs font-medium">{row.label}</TableCell>
                        <TableCell className="text-xs">{row.orders}</TableCell>
                        <TableCell className="text-xs">{row.items}</TableCell>
                        <TableCell className="text-xs font-bold text-right text-sky-700">
                          ৳{row.revenue.toLocaleString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </Card>
          )}

          {/* Orders List in Range */}
          <Card className="p-4 bg-white border border-gray-200 shadow-xs space-y-2">
            <div className="text-xs font-bold text-gray-800">
              Orders in Selected Period ({report.orders.length})
            </div>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order #</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Channel</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Items</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {report.orders.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={8}
                        className="text-center py-8 text-xs text-gray-400"
                      >
                        No orders found for the selected period.
                      </TableCell>
                    </TableRow>
                  ) : (
                    report.orders.map((o) => (
                      <TableRow key={o.id}>
                        <TableCell className="text-xs font-mono font-semibold">
                          {o.orderNumber}
                        </TableCell>
                        <TableCell className="text-xs text-gray-500 whitespace-nowrap">
                          {new Date(o.createdAt).toLocaleString()}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="secondary"
                            className={`text-[10px] ${
                              o.isPos
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-sky-100 text-sky-800'
                            }`}
                          >
                            {o.isPos ? 'POS' : 'Online'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs">
                          <div>{o.recipientName}</div>
                          {o.phone && (
                            <div className="text-[10px] text-gray-400">{o.phone}</div>
                          )}
                        </TableCell>
                        <TableCell className="text-xs">{o.itemCount}</TableCell>
                        <TableCell className="text-xs">
                          {o.paymentMethod}{' '}
                          <span className="text-[10px] text-gray-400">
                            ({o.paymentStatus})
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={o.status === 'CANCELLED' ? 'destructive' : 'secondary'}
                            className="text-[10px]"
                          >
                            {o.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs font-bold text-right">
                          ৳{o.amount.toLocaleString()}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </Card>
        </>
      ) : null}
    </div>
  )
}
