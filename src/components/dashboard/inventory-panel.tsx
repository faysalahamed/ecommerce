'use client'

import React, { useEffect, useState, useMemo } from 'react'
import {
  Warehouse as WarehouseIcon,
  Package,
  ArrowLeftRight,
  Plus,
  Search,
  AlertTriangle,
  History,
  SlidersHorizontal,
  Loader2,
  MapPin,
  Phone,
  CheckCircle2,
  Building2,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { toast } from 'sonner'

interface WarehouseItem {
  id: string
  name: string
  code: string
  type: 'WAREHOUSE' | 'HUB' | 'BRANCH' | string
  location?: string | null
  address?: string | null
  phone?: string | null
  isDefault: boolean
  isActive: boolean
  totalUnits: number
  skuCount: number
}

interface ProductInvRow {
  id: string
  name: string
  sku?: string | null
  stock: number
  price: number
  status: string
  category?: { name: string } | null
  inventories: Array<{
    id: string
    warehouseId: string
    quantity: number
    reorderLevel: number
    warehouse: { id: string; name: string; code: string; type: string; isActive: boolean }
  }>
}

interface InventoryLogRow {
  id: string
  type: string
  quantityChange: number
  balanceAfter: number
  reference?: string | null
  performedBy?: string | null
  createdAt: string
  product?: { name: string; sku?: string | null }
  warehouse?: { name: string; code: string; type: string }
}

export function InventoryPanel() {
  const [activeTab, setActiveTab] = useState<'stock' | 'warehouses' | 'logs'>('stock')
  const [loading, setLoading] = useState(true)
  const [warehouses, setWarehouses] = useState<WarehouseItem[]>([])
  const [products, setProducts] = useState<ProductInvRow[]>([])
  const [logs, setLogs] = useState<InventoryLogRow[]>([])

  const [searchQuery, setSearchQuery] = useState('')
  const [warehouseFilter, setWarehouseFilter] = useState('ALL')

  // Create Warehouse Modal
  const [whModalOpen, setWhModalOpen] = useState(false)
  const [whName, setWhName] = useState('')
  const [whCode, setWhCode] = useState('')
  const [whType, setWhType] = useState<'WAREHOUSE' | 'HUB' | 'BRANCH'>('HUB')
  const [whLocation, setWhLocation] = useState('')
  const [whAddress, setWhAddress] = useState('')
  const [whPhone, setWhPhone] = useState('')
  const [whDefault, setWhDefault] = useState(false)
  const [savingWh, setSavingWh] = useState(false)

  // Adjust Stock Modal
  const [adjustOpen, setAdjustOpen] = useState(false)
  const [adjustProduct, setAdjustProduct] = useState<ProductInvRow | null>(null)
  const [adjustWarehouseId, setAdjustWarehouseId] = useState('')
  const [adjustMode, setAdjustMode] = useState<'IN' | 'OUT' | 'SET'>('IN')
  const [adjustQty, setAdjustQty] = useState('10')
  const [adjustRef, setAdjustRef] = useState('')
  const [savingAdjust, setSavingAdjust] = useState(false)

  // Transfer Stock Modal
  const [transferOpen, setTransferOpen] = useState(false)
  const [transferProduct, setTransferProduct] = useState<ProductInvRow | null>(null)
  const [fromWhId, setFromWhId] = useState('')
  const [toWhId, setToWhId] = useState('')
  const [transferQty, setTransferQty] = useState('5')
  const [transferRef, setTransferRef] = useState('')
  const [savingTransfer, setSavingTransfer] = useState(false)

  const fetchInventory = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/inventory')
      const data = await res.json()
      if (res.ok && data.ok) {
        setWarehouses(data.warehouses || [])
        setProducts(data.products || [])
        setLogs(data.logs || [])
      } else {
        toast.error(data.error || 'Failed to load inventory')
      }
    } catch {
      toast.error('Network error loading inventory')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchInventory()
  }, [])

  const totalUnits = useMemo(
    () => warehouses.reduce((s, w) => s + (w.totalUnits || 0), 0),
    [warehouses]
  )

  const lowStockCount = useMemo(
    () =>
      products.filter(
        (p) =>
          p.stock <= 5 ||
          p.inventories.some((inv) => inv.quantity <= (inv.reorderLevel || 5))
      ).length,
    [products]
  )

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (warehouseFilter !== 'ALL') {
        const hasWh = p.inventories.some(
          (inv) => inv.warehouseId === warehouseFilter && inv.quantity > 0
        )
        if (!hasWh) return false
      }
      if (!searchQuery.trim()) return true
      const q = searchQuery.toLowerCase()
      return (
        p.name.toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        (p.category?.name || '').toLowerCase().includes(q)
      )
    })
  }, [products, warehouseFilter, searchQuery])

  const handleCreateWarehouse = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!whName.trim() || !whCode.trim()) {
      toast.error('Name and Code are required')
      return
    }
    setSavingWh(true)
    try {
      const res = await fetch('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_warehouse',
          name: whName.trim(),
          code: whCode.trim(),
          type: whType,
          location: whLocation.trim(),
          address: whAddress.trim(),
          phone: whPhone.trim(),
          isDefault: whDefault,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to create location')
      toast.success('Warehouse / Hub created!')
      setWhModalOpen(false)
      setWhName('')
      setWhCode('')
      setWhLocation('')
      setWhAddress('')
      setWhPhone('')
      setWhDefault(false)
      await fetchInventory()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to create')
    } finally {
      setSavingWh(false)
    }
  }

  const openAdjustModal = (prod: ProductInvRow) => {
    setAdjustProduct(prod)
    setAdjustWarehouseId(warehouses[0]?.id || '')
    setAdjustMode('IN')
    setAdjustQty('10')
    setAdjustRef('')
    setAdjustOpen(true)
  }

  const handleAdjustStock = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!adjustProduct || !adjustWarehouseId) return
    setSavingAdjust(true)
    try {
      const res = await fetch('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'adjust_stock',
          productId: adjustProduct.id,
          warehouseId: adjustWarehouseId,
          mode: adjustMode,
          quantity: Number(adjustQty),
          reference: adjustRef.trim() || undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Stock adjustment failed')
      toast.success(`Stock updated! Total across all locations: ${data.totalStock}`)
      setAdjustOpen(false)
      await fetchInventory()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Adjustment failed')
    } finally {
      setSavingAdjust(false)
    }
  }

  const openTransferModal = (prod: ProductInvRow) => {
    setTransferProduct(prod)
    const withStock = prod.inventories.find((inv) => inv.quantity > 0)
    const defaultFrom = withStock?.warehouseId || warehouses[0]?.id || ''
    const defaultTo = warehouses.find((w) => w.id !== defaultFrom)?.id || ''
    setFromWhId(defaultFrom)
    setToWhId(defaultTo)
    setTransferQty('5')
    setTransferRef('')
    setTransferOpen(true)
  }

  const handleTransferStock = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!transferProduct || !fromWhId || !toWhId) return
    if (fromWhId === toWhId) {
      toast.error('Source and destination locations must be different')
      return
    }
    setSavingTransfer(true)
    try {
      const res = await fetch('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'transfer_stock',
          productId: transferProduct.id,
          fromWarehouseId: fromWhId,
          toWarehouseId: toWhId,
          quantity: Number(transferQty),
          reference: transferRef.trim() || undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Transfer failed')
      toast.success('Stock transferred between locations!')
      setTransferOpen(false)
      await fetchInventory()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Transfer failed')
    } finally {
      setSavingTransfer(false)
    }
  }

  const toggleWarehouseActive = async (wh: WarehouseItem) => {
    try {
      const res = await fetch('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_warehouse',
          id: wh.id,
          isActive: !wh.isActive,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Update failed')
      toast.success(`${wh.name} ${!wh.isActive ? 'activated' : 'deactivated'}`)
      await fetchInventory()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Update failed')
    }
  }

  return (
    <div className="space-y-4">
      {/* Top Header + KPIs */}
      <Card className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
              <WarehouseIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Multi-Warehouse &amp; Hub Inventory
              </h2>
              <p className="text-xs text-slate-500">
                Track product stock across multiple warehouses, hubs, and branches; transfer stock and dispatch orders by location.
              </p>
            </div>
          </div>

          <Button
            size="sm"
            onClick={() => setWhModalOpen(true)}
            className="bg-sky-600 hover:bg-sky-700 text-white text-xs gap-1.5 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Warehouse / Hub
          </Button>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl bg-sky-50/70 border border-sky-100 flex items-center gap-3">
            <Building2 className="w-6 h-6 text-sky-600 shrink-0" />
            <div>
              <div className="text-[11px] font-semibold text-sky-700">Active Locations</div>
              <div className="text-lg font-bold text-slate-900">
                {warehouses.filter((w) => w.isActive).length} / {warehouses.length}
              </div>
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-100 flex items-center gap-3">
            <Package className="w-6 h-6 text-emerald-600 shrink-0" />
            <div>
              <div className="text-[11px] font-semibold text-emerald-700">Total Units in Stock</div>
              <div className="text-lg font-bold text-slate-900">{totalUnits.toLocaleString()}</div>
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-100 flex items-center gap-3">
            <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0" />
            <div>
              <div className="text-[11px] font-semibold text-amber-700">Low Stock Products</div>
              <div className="text-lg font-bold text-slate-900">{lowStockCount}</div>
            </div>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-slate-100">
          <Button
            size="sm"
            variant={activeTab === 'stock' ? 'default' : 'outline'}
            onClick={() => setActiveTab('stock')}
            className={`h-8 text-xs gap-1.5 ${activeTab === 'stock' ? 'bg-sky-600 hover:bg-sky-700 text-white' : ''}`}
          >
            <Package className="w-3.5 h-3.5" />
            Stock by Location ({products.length})
          </Button>
          <Button
            size="sm"
            variant={activeTab === 'warehouses' ? 'default' : 'outline'}
            onClick={() => setActiveTab('warehouses')}
            className={`h-8 text-xs gap-1.5 ${activeTab === 'warehouses' ? 'bg-sky-600 hover:bg-sky-700 text-white' : ''}`}
          >
            <WarehouseIcon className="w-3.5 h-3.5" />
            Warehouses &amp; Hubs ({warehouses.length})
          </Button>
          <Button
            size="sm"
            variant={activeTab === 'logs' ? 'default' : 'outline'}
            onClick={() => setActiveTab('logs')}
            className={`h-8 text-xs gap-1.5 ${activeTab === 'logs' ? 'bg-sky-600 hover:bg-sky-700 text-white' : ''}`}
          >
            <History className="w-3.5 h-3.5" />
            Movement Logs ({logs.length})
          </Button>
        </div>
      </Card>

      {loading ? (
        <Card className="p-10 text-center text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin mx-auto text-sky-600 mb-2" />
          <p className="text-xs">Loading multi-warehouse inventory...</p>
        </Card>
      ) : activeTab === 'stock' ? (
        <Card className="p-4 sm:p-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search product name, SKU, category..."
                className="pl-8 h-8 text-xs"
              />
            </div>

            <select
              value={warehouseFilter}
              onChange={(e) => setWarehouseFilter(e.target.value)}
              className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
            >
              <option value="ALL">All Warehouses &amp; Hubs</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.code})
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-slate-50/70">
                <TableRow>
                  <TableHead className="text-xs">Product</TableHead>
                  <TableHead className="text-xs">SKU</TableHead>
                  <TableHead className="text-xs">Total Stock</TableHead>
                  <TableHead className="text-xs">Location Breakdown (Warehouse / Hub)</TableHead>
                  <TableHead className="text-xs text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProducts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-xs text-slate-400">
                      No products matched your filter.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredProducts.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="text-xs font-semibold text-slate-900">
                        <div>{p.name}</div>
                        <div className="text-[10px] font-normal text-slate-500">
                          {p.category?.name || 'General'}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs font-mono text-slate-600">
                        {p.sku || '—'}
                      </TableCell>
                      <TableCell className="text-xs font-bold">
                        <Badge
                          variant="outline"
                          className={
                            p.stock <= 5
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }
                        >
                          {p.stock} units
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1.5">
                          {p.inventories.length === 0 ? (
                            <span className="text-[11px] text-slate-400 italic">Not assigned</span>
                          ) : (
                            p.inventories.map((inv) => (
                              <span
                                key={inv.id}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                                  inv.quantity <= inv.reorderLevel
                                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                                    : 'bg-slate-50 text-slate-700 border-slate-200'
                                }`}
                              >
                                <span className="font-mono text-sky-700">{inv.warehouse.code}:</span>
                                <span>{inv.quantity}</span>
                              </span>
                            ))
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openAdjustModal(p)}
                            className="h-7 px-2 text-[11px] border-sky-200 text-sky-700 hover:bg-sky-50 gap-1"
                          >
                            <SlidersHorizontal className="w-3 h-3" />
                            Adjust
                          </Button>
                          {warehouses.length >= 2 && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openTransferModal(p)}
                              className="h-7 px-2 text-[11px] border-indigo-200 text-indigo-700 hover:bg-indigo-50 gap-1"
                            >
                              <ArrowLeftRight className="w-3 h-3" />
                              Transfer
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
      ) : activeTab === 'warehouses' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {warehouses.map((w) => (
            <Card
              key={w.id}
              className="p-4 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h3 className="text-sm font-bold text-slate-900">{w.name}</h3>
                    {w.isDefault && (
                      <Badge className="bg-sky-100 text-sky-800 text-[10px]">Default</Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="font-mono text-[11px] bg-slate-100 px-2 py-0.5 rounded text-slate-700 font-semibold">
                      {w.code}
                    </span>
                    <Badge variant="outline" className="text-[10px]">
                      {w.type}
                    </Badge>
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className={
                    w.isActive
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px]'
                      : 'bg-slate-100 text-slate-500 text-[10px]'
                  }
                >
                  {w.isActive ? 'Active' : 'Inactive'}
                </Badge>
              </div>

              <div className="space-y-1 text-xs text-slate-600">
                {w.location && (
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>{w.location}{w.address ? ` — ${w.address}` : ''}</span>
                  </div>
                )}
                {w.phone && (
                  <div className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>{w.phone}</span>
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <div>
                  <span className="text-slate-500">Stock: </span>
                  <strong className="text-slate-900">{w.totalUnits} units</strong>
                  <span className="text-slate-400 ml-1">({w.skuCount} SKUs)</span>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => toggleWarehouseActive(w)}
                  className="h-7 text-[11px] text-sky-700 hover:bg-sky-50"
                >
                  {w.isActive ? 'Deactivate' : 'Activate'}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="border border-slate-200/80 rounded-2xl overflow-hidden bg-white shadow-xs">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-slate-50/70">
                <TableRow>
                  <TableHead className="text-xs">Time</TableHead>
                  <TableHead className="text-xs">Product</TableHead>
                  <TableHead className="text-xs">Location</TableHead>
                  <TableHead className="text-xs">Type</TableHead>
                  <TableHead className="text-xs">Change</TableHead>
                  <TableHead className="text-xs">Balance</TableHead>
                  <TableHead className="text-xs">Reference / By</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-xs text-slate-400">
                      No stock movement logs recorded yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  logs.map((l) => (
                    <TableRow key={l.id}>
                      <TableCell className="text-[11px] text-slate-500 whitespace-nowrap">
                        {new Date(l.createdAt).toLocaleString()}
                      </TableCell>
                      <TableCell className="text-xs font-semibold text-slate-900">
                        {l.product?.name || '—'}
                      </TableCell>
                      <TableCell className="text-xs">
                        {l.warehouse?.name} ({l.warehouse?.code})
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[10px]">
                          {l.type}
                        </Badge>
                      </TableCell>
                      <TableCell
                        className={`text-xs font-bold ${
                          l.quantityChange > 0 ? 'text-emerald-600' : 'text-red-600'
                        }`}
                      >
                        {l.quantityChange > 0 ? `+${l.quantityChange}` : l.quantityChange}
                      </TableCell>
                      <TableCell className="text-xs font-mono">{l.balanceAfter}</TableCell>
                      <TableCell className="text-[11px] text-slate-600">
                        <div>{l.reference || '—'}</div>
                        {l.performedBy && (
                          <div className="text-[10px] text-slate-400">by {l.performedBy}</div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}

      {/* Add Warehouse / Hub Modal */}
      <Dialog open={whModalOpen} onOpenChange={setWhModalOpen}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">Add Warehouse / Hub / Branch</DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Create a new fulfillment location to store and dispatch products from.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateWarehouse} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Location Name *</Label>
                <Input
                  value={whName}
                  onChange={(e) => setWhName(e.target.value)}
                  placeholder="e.g. Chattogram Hub"
                  className="h-9 text-xs"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Short Code *</Label>
                <Input
                  value={whCode}
                  onChange={(e) => setWhCode(e.target.value.toUpperCase())}
                  placeholder="e.g. CTG-HUB"
                  className="h-9 text-xs font-mono uppercase"
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Type</Label>
                <select
                  value={whType}
                  onChange={(e) => setWhType(e.target.value as any)}
                  className="w-full h-9 rounded-md border border-slate-200 px-2.5 text-xs"
                >
                  <option value="WAREHOUSE">Warehouse</option>
                  <option value="HUB">Delivery Hub</option>
                  <option value="BRANCH">Branch Store</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">City / Area</Label>
                <Input
                  value={whLocation}
                  onChange={(e) => setWhLocation(e.target.value)}
                  placeholder="e.g. Chattogram"
                  className="h-9 text-xs"
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Full Address</Label>
              <Input
                value={whAddress}
                onChange={(e) => setWhAddress(e.target.value)}
                placeholder="Street, Area, Landmark"
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Contact Phone</Label>
              <Input
                value={whPhone}
                onChange={(e) => setWhPhone(e.target.value)}
                placeholder="01XXXXXXXXX"
                className="h-9 text-xs"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={whDefault}
                onChange={(e) => setWhDefault(e.target.checked)}
              />
              Set as default primary warehouse
            </label>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setWhModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={savingWh} className="bg-sky-600 hover:bg-sky-700 text-white">
                {savingWh ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" /> : <CheckCircle2 className="w-3.5 h-3.5 mr-1" />}
                Save Location
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Adjust Stock Modal */}
      <Dialog open={adjustOpen} onOpenChange={setAdjustOpen}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">Adjust Stock by Location</DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              {adjustProduct?.name}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAdjustStock} className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Warehouse / Hub</Label>
              <select
                value={adjustWarehouseId}
                onChange={(e) => setAdjustWarehouseId(e.target.value)}
                className="w-full h-9 rounded-md border border-slate-200 px-2.5 text-xs"
                required
              >
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.code})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Action</Label>
                <select
                  value={adjustMode}
                  onChange={(e) => setAdjustMode(e.target.value as any)}
                  className="w-full h-9 rounded-md border border-slate-200 px-2.5 text-xs"
                >
                  <option value="IN">Stock In (+ Add)</option>
                  <option value="OUT">Stock Out (- Remove)</option>
                  <option value="SET">Set Exact Qty</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Quantity</Label>
                <Input
                  type="number"
                  min={0}
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(e.target.value)}
                  className="h-9 text-xs"
                  required
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Reference / Note</Label>
              <Input
                value={adjustRef}
                onChange={(e) => setAdjustRef(e.target.value)}
                placeholder="e.g. Purchase batch #104"
                className="h-9 text-xs"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setAdjustOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={savingAdjust} className="bg-sky-600 hover:bg-sky-700 text-white">
                {savingAdjust && <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" />}
                Update Stock
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Transfer Stock Modal */}
      <Dialog open={transferOpen} onOpenChange={setTransferOpen}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">Transfer Stock Between Locations</DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              {transferProduct?.name}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleTransferStock} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">From (Source)</Label>
                <select
                  value={fromWhId}
                  onChange={(e) => setFromWhId(e.target.value)}
                  className="w-full h-9 rounded-md border border-slate-200 px-2.5 text-xs"
                  required
                >
                  {warehouses.map((w) => {
                    const qty = transferProduct?.inventories.find((i) => i.warehouseId === w.id)?.quantity || 0
                    return (
                      <option key={w.id} value={w.id}>
                        {w.code} (Avail: {qty})
                      </option>
                    )
                  })}
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">To (Destination)</Label>
                <select
                  value={toWhId}
                  onChange={(e) => setToWhId(e.target.value)}
                  className="w-full h-9 rounded-md border border-slate-200 px-2.5 text-xs"
                  required
                >
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Quantity to Transfer</Label>
              <Input
                type="number"
                min={1}
                value={transferQty}
                onChange={(e) => setTransferQty(e.target.value)}
                className="h-9 text-xs"
                required
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Transfer Note</Label>
              <Input
                value={transferRef}
                onChange={(e) => setTransferRef(e.target.value)}
                placeholder="e.g. Restock Chattogram Hub"
                className="h-9 text-xs"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setTransferOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={savingTransfer} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                {savingTransfer && <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" />}
                Transfer Stock
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
