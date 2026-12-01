'use client'

import React, { useEffect, useState } from 'react'
import {
  Users,
  Search,
  Eye,
  TrendingUp,
  RefreshCw,
  Globe,
  UserCheck,
  UserX,
  ExternalLink,
  Clock,
  Sparkles,
  Activity,
  ArrowUpRight,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { useStore } from '@/lib/store'

export function AnalyticsViewPanel() {
  const navigate = useStore((s) => s.navigate)

  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<any>(null)

  const fetchStats = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/analytics/stats')
      if (res.ok) {
        const json = await res.json()
        setData(json)
      } else {
        toast.error('Failed to load analytics data')
      }
    } catch {
      toast.error('Error connecting to analytics service')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStats()
  }, [])

  const stats = data?.stats || {
    totalEvents: 0,
    totalUniqueVisitors: 0,
    loggedInVisitorsCount: 0,
    guestVisitorsCount: 0,
    totalSearches: 0,
    totalProductViews: 0,
  }

  const topSearches: { query: string; count: number }[] = data?.topSearches || []
  const topProducts: { productId: string; productName: string; count: number }[] = data?.topProducts || []
  const recentEvents: any[] = data?.recentEvents || []

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
              <Activity className="h-5 w-5 text-[#0284C7]" />
              Visitor, Search &amp; Product View Analytics
            </h2>
            <span className="flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Live Tracking
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time tracking of unique visitors (including non-logged-in guest sessions via persistent cookies), search queries, and product views.
          </p>
        </div>

        <Button
          type="button"
          onClick={fetchStats}
          disabled={loading}
          variant="outline"
          size="sm"
          className="text-xs h-9 border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl"
        >
          <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? 'animate-spin text-[#0284C7]' : ''}`} />
          Refresh Stats
        </Button>
      </div>

      {/* 5 Big Stat Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4">
        {/* Total Unique Visitors */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Visitors</span>
            <Globe className="h-4 w-4 text-[#0284C7]" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {stats.totalUniqueVisitors}
          </div>
          <p className="text-[10px] text-slate-400">All unique visitor cookies</p>
        </div>

        {/* Guest / Non-logged in */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Guest Visitors</span>
            <UserX className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-amber-600 tracking-tight">
            {stats.guestVisitorsCount}
          </div>
          <p className="text-[10px] text-slate-400">Tracked anonymously</p>
        </div>

        {/* Logged in Users */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Logged-In Users</span>
            <UserCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-emerald-600 tracking-tight">
            {stats.loggedInVisitorsCount}
          </div>
          <p className="text-[10px] text-slate-400">Verified accounts</p>
        </div>

        {/* Total Searches */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Searches Made</span>
            <Search className="h-4 w-4 text-[#0284C7]" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-[#0284C7] tracking-tight">
            {stats.totalSearches}
          </div>
          <p className="text-[10px] text-slate-400">Search queries run</p>
        </div>

        {/* Total Product Views */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Product Views</span>
            <Eye className="h-4 w-4 text-purple-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-purple-600 tracking-tight">
            {stats.totalProductViews}
          </div>
          <p className="text-[10px] text-slate-400">Total catalog impressions</p>
        </div>
      </div>

      {/* Two Column Grid: Top Searches & Top Products */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Search Queries */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Search className="h-4 w-4 text-[#0284C7]" />
              <h3 className="text-sm font-bold text-slate-900">Top Searched Keywords</h3>
            </div>
            <span className="text-xs text-slate-400">{topSearches.length} keywords</span>
          </div>

          {topSearches.length === 0 ? (
            <p className="text-xs text-slate-400 italic py-6 text-center">No search queries recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[360px] overflow-y-auto">
              {topSearches.map((s, idx) => (
                <div key={idx} className="py-2.5 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-[10px]">
                      {idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate({ name: 'search', query: s.query })}
                      className="font-semibold text-slate-800 hover:text-[#0284C7] transition flex items-center gap-1 group"
                    >
                      <span>{s.query}</span>
                      <ArrowUpRight className="h-3 w-3 opacity-0 group-hover:opacity-100 text-[#0284C7] transition" />
                    </button>
                  </div>
                  <span className="font-bold text-[#0284C7] bg-sky-50 px-2 py-0.5 rounded-full text-[11px] border border-sky-100">
                    {s.count} searches
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Most Viewed Products */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-purple-600" />
              <h3 className="text-sm font-bold text-slate-900">Most Viewed Products</h3>
            </div>
            <span className="text-xs text-slate-400">{topProducts.length} products</span>
          </div>

          {topProducts.length === 0 ? (
            <p className="text-xs text-slate-400 italic py-6 text-center">No product views recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[360px] overflow-y-auto">
              {topProducts.map((p, idx) => (
                <div key={idx} className="py-2.5 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5 truncate max-w-[280px]">
                    <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-[10px] shrink-0">
                      {idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate({ name: 'product', productId: p.productId })}
                      className="font-semibold text-slate-800 hover:text-[#0284C7] transition truncate text-left"
                      title={p.productName}
                    >
                      {p.productName}
                    </button>
                  </div>
                  <span className="font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full text-[11px] border border-purple-100 shrink-0">
                    {p.count} views
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Real-Time Live Activity Feed */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-slate-600" />
            <h3 className="text-sm font-bold text-slate-900">Real-Time Visitor Activity Feed</h3>
          </div>
          <span className="text-xs text-slate-400">Latest 40 actions</span>
        </div>

        {recentEvents.length === 0 ? (
          <p className="text-xs text-slate-400 italic py-6 text-center">No visitor events recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] text-slate-400 uppercase tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-2 pr-3">Time</th>
                  <th className="py-2 px-3">Type</th>
                  <th className="py-2 px-3">User Status</th>
                  <th className="py-2 px-3">Visitor ID</th>
                  <th className="py-2 px-3">Details / Path</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {recentEvents.map((ev) => {
                  const eventTime = new Date(ev.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })

                  const isGuest = !ev.userId

                  let badgeColor = 'bg-slate-100 text-slate-700'
                  if (ev.eventType === 'SEARCH') badgeColor = 'bg-sky-50 text-[#0284C7] border border-sky-200 font-bold'
                  else if (ev.eventType === 'PRODUCT_VIEW') badgeColor = 'bg-purple-50 text-purple-700 border border-purple-200 font-bold'
                  else if (ev.eventType === 'STORE_VIEW') badgeColor = 'bg-teal-50 text-teal-700 border border-teal-200 font-bold'
                  else if (ev.eventType === 'PAGE_VIEW') badgeColor = 'bg-slate-100 text-slate-600'

                  return (
                    <tr key={ev.id} className="hover:bg-slate-50/60 transition">
                      <td className="py-2 pr-3 text-slate-400 font-mono text-[11px] whitespace-nowrap">
                        {eventTime}
                      </td>
                      <td className="py-2 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] ${badgeColor}`}>
                          {ev.eventType}
                        </span>
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap">
                        {isGuest ? (
                          <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded text-[10px] font-semibold border border-amber-200">
                            Guest
                          </span>
                        ) : (
                          <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[10px] font-semibold border border-emerald-200">
                            Logged In
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-3 font-mono text-[10px] text-slate-500 max-w-[140px] truncate">
                        {ev.visitorId}
                      </td>
                      <td className="py-2 px-3 max-w-[320px] truncate text-slate-800">
                        {ev.query ? (
                          <span>
                            Searched: <strong className="text-[#0284C7]">&quot;{ev.query}&quot;</strong>
                          </span>
                        ) : ev.productName ? (
                          <span>
                            Viewed: <strong className="text-purple-900">{ev.productName}</strong>
                          </span>
                        ) : ev.storeName ? (
                          <span>
                            Store: <strong className="text-teal-900">{ev.storeName}</strong>
                          </span>
                        ) : (
                          <span className="text-slate-500 font-mono text-[11px]">{ev.path || '/'}</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

