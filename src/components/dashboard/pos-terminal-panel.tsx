'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  Banknote,
  Barcode,
  CheckCircle2,
  CreditCard,
  History,
  Minus,
  Plus,
  Printer,
  Receipt,
  RefreshCw,
  Search,
  ShoppingCart,
  Smartphone,
  Trash2,
  User,
  Warehouse,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

interface PosWarehouse {
  id: string
  name: string
  code: string
  isDefault: boolean
  isActive: boolean
}

interface PosProduct {
  id: string
  name: string
  sku?: string | null
  stock: number
  price: number
  status: string
  images: string
  category?: { name: string } | null
  inventories?: { warehouseId: string; quantity: number }[]
}

interface PosCartItem {
  product: PosProduct
  quantity: number
}

interface PosReceipt {
  orderNumber: string
  createdAt: string
  cashier: string
  customerName: string
  customerPhone: string
  paymentMethod: string
  subtotal: number
  discount: number
  couponCode?: string | null
  total: number
  cashReceived: number
  changeDue: number
  items: {
    id: string
    name: string
    price: number
    quantity: number
  }[]
}

function getFirstImage(imagesRaw: string): string {
  try {
    const arr = JSON.parse(imagesRaw || '[]')
    return Array.isArray(arr) && arr[0] ? String(arr[0]) : ''
  } catch {
    return ''
  }
}

export function PosTerminalPanel() {
  const [warehouses, setWarehouses] = useState<PosWarehouse[]>([])
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>('')
  const [products, setProducts] = useState<PosProduct[]>([])
  const [mobileCartOpen, setMobileCartOpen] = useState(false)
  const [loading, setLoading] = useState(true)

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL')
  const searchInputRef = useRef<HTMLInputElement>(null)

  // Cart & checkout state
  const [cart, setCart] = useState<PosCartItem[]>([])
  const [customerId, setCustomerId] = useState<string | null>(null)
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [customerAddress, setCustomerAddress] = useState('')
  const [lookupStatus, setLookupStatus] = useState<'idle' | 'searching' | 'found' | 'not_found'>('idle')
  const [couponCode, setCouponCode] = useState('')
  const [manualDiscount, setManualDiscount] = useState<string>('')
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'CARD' | 'BKASH' | 'NAGAD'>('CASH')
  const [paymentRef, setPaymentRef] = useState('')
  const [cashReceived, setCashReceived] = useState<string>('')
  const [submitting, setSubmitting] = useState(false)

  // Today stats & recent POS orders
  const [todayCount, setTodayCount] = useState(0)
  const [todayRevenue, setTodayRevenue] = useState(0)
  const [recentOrders, setRecentOrders] = useState<any[]>([])
  const [historyOpen, setHistoryOpen] = useState(false)

  // Receipt modal
  const [activeReceipt, setActiveReceipt] = useState<PosReceipt | null>(null)

  const loadPosData = async () => {
    setLoading(true)
    try {
      const [invRes, posRes] = await Promise.all([
        fetch('/api/inventory'),
        fetch('/api/pos/orders'),
      ])
      if (invRes.ok) {
        const invData = await invRes.json()
        const activeWh: PosWarehouse[] = (invData.warehouses || []).filter(
          (w: PosWarehouse) => w.isActive
        )
        setWarehouses(activeWh)
        if (!selectedWarehouseId && activeWh.length > 0) {
          const def = activeWh.find((w) => w.isDefault) || activeWh[0]
          setSelectedWarehouseId(def.id)
        }
        setProducts(invData.products || [])
      }
      if (posRes.ok) {
        const posData = await posRes.json()
        setTodayCount(posData.todayCount || 0)
        setTodayRevenue(posData.todayRevenue || 0)
        setRecentOrders(posData.recentOrders || [])
      }
    } catch {
      toast.error('Failed to load POS catalog')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPosData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Auto-lookup customer name & address from DB when typing phone number
  useEffect(() => {
    const digits = customerPhone.replace(/\D/g, '')
    if (digits.length < 6) {
      setLookupStatus('idle')
      setCustomerId(null)
      return
    }

    const timer = setTimeout(async () => {
      try {
        setLookupStatus('searching')
        const res = await fetch(`/api/pos/orders?lookupPhone=${encodeURIComponent(customerPhone.trim())}`)
        const data = await res.json().catch(() => ({}))
        if (res.ok && data.found && data.customer) {
          setLookupStatus('found')
          setCustomerId(data.customer.id || null)
          if (data.customer.name) {
            setCustomerName(data.customer.name)
          }
          if (data.customer.address) {
            setCustomerAddress(data.customer.address)
          }
        } else {
          setLookupStatus('not_found')
          setCustomerId(null)
        }
      } catch {
        setLookupStatus('idle')
      }
    }, 350)

    return () => clearTimeout(timer)
  }, [customerPhone])

  const getProductStock = (p: PosProduct): number => {
    if (selectedWarehouseId && Array.isArray(p.inventories) && p.inventories.length > 0) {
      const row = p.inventories.find((inv) => inv.warehouseId === selectedWarehouseId)
      if (row) return row.quantity
    }
    return p.stock
  }

  const categories = useMemo(() => {
    const set = new Set<string>()
    products.forEach((p) => {
      if (p.category?.name) set.add(p.category.name)
    })
    return ['ALL', ...Array.from(set)]
  }, [products])

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return products.filter((p) => {
      if (selectedCategory !== 'ALL' && p.category?.name !== selectedCategory) return false
      if (!q) return true
      return (
        p.name.toLowerCase().includes(q) ||
        (p.sku && p.sku.toLowerCase().includes(q)) ||
        (p.category?.name && p.category.name.toLowerCase().includes(q))
      )
    })
  }, [products, searchQuery, selectedCategory])

  const addToCart = (product: PosProduct) => {
    const available = getProductStock(product)
    if (available <= 0) {
      toast.error(`"${product.name}" is out of stock`)
      return
    }
    setCart((prev) => {
      const existing = prev.find((c) => c.product.id === product.id)
      if (existing) {
        if (existing.quantity + 1 > available) {
          toast.error(`Only ${available} unit(s) available for "${product.name}"`)
          return prev
        }
        return prev.map((c) =>
          c.product.id === product.id ? { ...c, quantity: c.quantity + 1 } : c
        )
      }
      return [...prev, { product, quantity: 1 }]
    })
  }

  const updateCartQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id !== productId) return item
          const nextQty = item.quantity + delta
          if (nextQty <= 0) return null
          const maxStock = getProductStock(item.product)
          if (nextQty > maxStock) {
            toast.error(`Only ${maxStock} unit(s) available`)
            return item
          }
          return { ...item, quantity: nextQty }
        })
        .filter((x): x is PosCartItem => x !== null)
    )
  }

  const handleBarcodeEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return
    e.preventDefault()
    const q = searchQuery.trim().toLowerCase()
    if (!q) return
    const exactSku = products.find((p) => p.sku && p.sku.toLowerCase() === q)
    if (exactSku) {
      addToCart(exactSku)
      setSearchQuery('')
      toast.success(`Added ${exactSku.name}`)
      return
    }
    if (filteredProducts.length === 1) {
      addToCart(filteredProducts[0])
      setSearchQuery('')
      toast.success(`Added ${filteredProducts[0].name}`)
    }
  }

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [cart]
  )
  const numericDiscount = Math.min(subtotal, Math.max(0, Number(manualDiscount) || 0))
  const estimatedTotal = Math.max(0, Math.round(subtotal - numericDiscount))
  const numericCash = Number(cashReceived) || 0
  const changeDue =
    paymentMethod === 'CASH' && numericCash > estimatedTotal
      ? numericCash - estimatedTotal
      : 0

  const handleCompleteSale = async () => {
    if (cart.length === 0) {
      toast.error('Add at least one item to the POS cart')
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch('/api/pos/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cart.map((c) => ({
            productId: c.product.id,
            quantity: c.quantity,
          })),
          warehouseId: selectedWarehouseId || null,
          customerId: customerId || null,
          customerName: customerName.trim() || 'Walk-in Customer',
          customerPhone: customerPhone.trim() || '00000000000',
          customerAddress: customerAddress.trim() || '',
          paymentMethod,
          paymentRef: paymentRef.trim() || null,
          couponCode: couponCode.trim() || null,
          manualDiscount: numericDiscount,
          cashReceived: paymentMethod === 'CASH' ? numericCash || estimatedTotal : estimatedTotal,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || 'Failed to complete sale')
      }

      toast.success(`Sale ${data.receipt?.orderNumber} completed!`)
      setActiveReceipt(data.receipt)
      setCart([])
      setMobileCartOpen(false)
      setCustomerId(null)
      setCustomerName('')
      setCustomerPhone('')
      setCustomerAddress('')
      setLookupStatus('idle')
      setCouponCode('')
      setManualDiscount('')
      setPaymentRef('')
      setCashReceived('')
      await loadPosData()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Checkout failed')
    } finally {
      setSubmitting(false)
    }
  }

  const handlePrintReceipt = (receipt: PosReceipt) => {
    const win = window.open('', '_blank', 'width=380,height=640')
    if (!win) {
      window.print()
      return
    }
    const itemsHtml = receipt.items
      .map(
        (it) =>
          `<tr>
            <td style="padding:4px 0;">${it.name}<br/><small>${it.quantity} x ৳${it.price.toLocaleString()}</small></td>
            <td style="text-align:right;padding:4px 0;">৳${(it.price * it.quantity).toLocaleString()}</td>
          </tr>`
      )
      .join('')

    win.document.write(`
      <html>
        <head>
          <title>Receipt ${receipt.orderNumber}</title>
          <style>
            body { font-family: monospace; width: 290px; margin: 0 auto; padding: 12px; font-size: 12px; color: #111; }
            h2 { text-align: center; margin: 0 0 4px; font-size: 16px; }
            .center { text-align: center; }
            .line { border-top: 1px dashed #999; margin: 8px 0; }
            table { width: 100%; border-collapse: collapse; }
            .tot { font-weight: bold; font-size: 14px; }
          </style>
        </head>
        <body>
          <h2>IN-STORE POS RECEIPT</h2>
          <div class="center">${receipt.orderNumber}</div>
          <div class="center">${new Date(receipt.createdAt).toLocaleString()}</div>
          <div class="line"></div>
          <div>Cashier: ${receipt.cashier}</div>
          <div>Customer: ${receipt.customerName}</div>
          <div>Phone: ${receipt.customerPhone}</div>
          <div>Payment: ${receipt.paymentMethod}</div>
          <div class="line"></div>
          <table>${itemsHtml}</table>
          <div class="line"></div>
          <table>
            <tr><td>Subtotal</td><td style="text-align:right">৳${receipt.subtotal.toLocaleString()}</td></tr>
            ${receipt.discount > 0 ? `<tr><td>Discount</td><td style="text-align:right">-৳${receipt.discount.toLocaleString()}</td></tr>` : ''}
            <tr class="tot"><td>TOTAL</td><td style="text-align:right">৳${receipt.total.toLocaleString()}</td></tr>
            <tr><td>Paid</td><td style="text-align:right">৳${receipt.cashReceived.toLocaleString()}</td></tr>
            ${receipt.changeDue > 0 ? `<tr><td>Change</td><td style="text-align:right">৳${receipt.changeDue.toLocaleString()}</td></tr>` : ''}
          </table>
          <div class="line"></div>
          <div class="center">Thank you for shopping with us!</div>
        </body>
      </html>
    `)
    win.document.close()
    win.focus()
    win.print()
  }

  const totalCartItems = cart.reduce((s, c) => s + c.quantity, 0)

  const handleClearCart = () => {
    setCart([])
    setCustomerId(null)
    setCustomerName('')
    setCustomerPhone('')
    setCustomerAddress('')
    setLookupStatus('idle')
    setCouponCode('')
    setManualDiscount('')
    setCashReceived('')
    setPaymentRef('')
    toast.info('Current sale cleared')
  }

  const cartCheckoutContent = (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 border-b border-gray-100 pb-2.5 pr-9 lg:pr-0">
        <h3 className="font-bold text-sm text-gray-900 flex items-center gap-1.5">
          <ShoppingCart className="h-4 w-4 text-sky-600" />
          Current Sale ({totalCartItems} items)
        </h3>
        {cart.length > 0 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClearCart}
            className="h-7 px-2.5 text-xs font-semibold border-red-200 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white hover:border-red-600 hover:shadow-xs transition-all duration-150 cursor-pointer gap-1 shrink-0"
          >
            <Trash2 className="h-3 w-3" />
            Clear
          </Button>
        )}
      </div>

      {/* Customer Info (Auto-lookup by Phone) */}
      <div className="space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label className="text-[11px] font-semibold flex items-center justify-between">
              <span>Phone (optional)</span>
              {lookupStatus === 'searching' && (
                <span className="text-[10px] text-sky-600 font-normal">Checking...</span>
              )}
              {lookupStatus === 'found' && (
                <span className="text-[10px] text-emerald-600 font-bold">✓ Found</span>
              )}
            </Label>
            <Input
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="017..."
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-[11px] font-semibold flex items-center gap-1">
              <User className="h-3 w-3 text-gray-400" /> Customer
            </Label>
            <Input
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Walk-in Customer"
              className="h-8 text-xs"
            />
          </div>
        </div>
        <div className="space-y-1">
          <Label className="text-[11px] font-semibold">Address (optional)</Label>
          <Input
            value={customerAddress}
            onChange={(e) => setCustomerAddress(e.target.value)}
            placeholder="Auto-filled if saved, or leave blank for In-Store POS"
            className="h-8 text-xs"
          />
        </div>
      </div>

      {/* Cart Items */}
      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
        {cart.length === 0 ? (
          <div className="py-8 text-center text-xs text-gray-400 border border-dashed border-gray-200 rounded-lg">
            Tap products or scan a SKU to begin
          </div>
        ) : (
          cart.map((item) => (
            <div
              key={item.product.id}
              className="flex items-center justify-between gap-2 p-2 rounded-lg bg-gray-50 border border-gray-100"
            >
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-gray-900 truncate">
                  {item.product.name}
                </div>
                <div className="text-[11px] text-gray-500">
                  ৳{item.product.price.toLocaleString()} × {item.quantity} ={' '}
                  <strong className="text-gray-800">
                    ৳{(item.product.price * item.quantity).toLocaleString()}
                  </strong>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  onClick={() => updateCartQty(item.product.id, -1)}
                  className="h-7 w-7 border-slate-200 bg-white hover:bg-sky-50 hover:text-sky-700 hover:border-sky-300 transition-all cursor-pointer"
                >
                  <Minus className="h-3 w-3" />
                </Button>
                <span className="w-6 text-center text-xs font-bold">
                  {item.quantity}
                </span>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  onClick={() => updateCartQty(item.product.id, 1)}
                  className="h-7 w-7 border-slate-200 bg-white hover:bg-sky-50 hover:text-sky-700 hover:border-sky-300 transition-all cursor-pointer"
                >
                  <Plus className="h-3 w-3" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  onClick={() => updateCartQty(item.product.id, -item.quantity)}
                  className="h-7 w-7 border-red-200 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white hover:border-red-600 transition-all cursor-pointer"
                  title="Remove item"
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Discount & Coupon */}
      <div className="grid grid-cols-2 gap-2 pt-1 border-t border-gray-100">
        <div className="space-y-1">
          <Label className="text-[11px] font-semibold">Coupon Code</Label>
          <Input
            value={couponCode}
            onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
            placeholder="Optional"
            className="h-8 text-xs uppercase"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[11px] font-semibold">Extra Discount (৳)</Label>
          <Input
            type="number"
            min={0}
            value={manualDiscount}
            onChange={(e) => setManualDiscount(e.target.value)}
            placeholder="0"
            className="h-8 text-xs"
          />
        </div>
      </div>

      {/* Payment Method */}
      <div className="space-y-2">
        <Label className="text-[11px] font-semibold">Payment Method</Label>
        <div className="grid grid-cols-4 gap-1.5">
          {(
            [
              { id: 'CASH', label: 'Cash', icon: Banknote },
              { id: 'CARD', label: 'Card', icon: CreditCard },
              { id: 'BKASH', label: 'bKash', icon: Smartphone },
              { id: 'NAGAD', label: 'Nagad', icon: Smartphone },
            ] as const
          ).map((pm) => {
            const Icon = pm.icon
            return (
              <button
                key={pm.id}
                type="button"
                onClick={() => setPaymentMethod(pm.id)}
                className={`flex flex-col items-center justify-center gap-1 py-2 rounded-lg border text-[11px] font-semibold transition cursor-pointer ${
                  paymentMethod === pm.id
                    ? 'border-sky-600 bg-sky-50 text-sky-700'
                    : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {pm.label}
              </button>
            )
          })}
        </div>

        {paymentMethod === 'CASH' ? (
          <div className="grid grid-cols-2 gap-2 pt-1">
            <div className="space-y-1">
              <Label className="text-[11px] font-semibold">Cash Received (৳)</Label>
              <Input
                type="number"
                min={0}
                value={cashReceived}
                onChange={(e) => setCashReceived(e.target.value)}
                placeholder={String(estimatedTotal)}
                className="h-8 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] font-semibold">Change Due</Label>
              <div className="h-8 rounded-md bg-emerald-50 border border-emerald-200 px-3 flex items-center text-xs font-bold text-emerald-800">
                ৳{changeDue.toLocaleString()}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-1 pt-1">
            <Label className="text-[11px] font-semibold">
              Transaction / Reference ID (optional)
            </Label>
            <Input
              value={paymentRef}
              onChange={(e) => setPaymentRef(e.target.value)}
              placeholder="TrxID / Last 4 digits"
              className="h-8 text-xs"
            />
          </div>
        )}
      </div>

      {/* Totals & Complete Button */}
      <div className="border-t border-gray-100 pt-3 space-y-1.5 text-xs">
        <div className="flex justify-between text-gray-600">
          <span>Subtotal</span>
          <span>৳{subtotal.toLocaleString()}</span>
        </div>
        {numericDiscount > 0 && (
          <div className="flex justify-between text-emerald-600">
            <span>Discount</span>
            <span>-৳{numericDiscount.toLocaleString()}</span>
          </div>
        )}
        <div className="flex justify-between text-base font-black text-gray-900 pt-1">
          <span>Total</span>
          <span>৳{estimatedTotal.toLocaleString()}</span>
        </div>

        <Button
          type="button"
          onClick={handleCompleteSale}
          disabled={submitting || cart.length === 0}
          className="w-full h-10 mt-2 bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm"
        >
          <CheckCircle2 className="h-4 w-4 mr-1.5" />
          {submitting ? 'Processing Sale...' : `Complete Sale (৳${estimatedTotal.toLocaleString()})`}
        </Button>
      </div>
    </div>
  )

  return (
    <div className="space-y-4 pb-24 lg:pb-0">
      {/* Top POS Bar */}
      <Card className="p-4 bg-white border border-gray-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-base text-gray-900 flex items-center gap-2">
            <Receipt className="h-5 w-5 text-sky-600" />
            POS Terminal
          </h2>
          <p className="text-xs text-gray-500">
            Scan SKU/barcode or tap products for instant in-store counter checkout
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg text-xs">
            <span className="text-emerald-700 font-medium">Today&apos;s Sales:</span>
            <span className="font-bold text-emerald-900">
              {todayCount} ({`৳${todayRevenue.toLocaleString()}`})
            </span>
          </div>

          {warehouses.length > 0 && (
            <div className="flex items-center gap-1.5">
              <Warehouse className="h-4 w-4 text-gray-500" />
              <select
                value={selectedWarehouseId}
                onChange={(e) => setSelectedWarehouseId(e.target.value)}
                className="h-8 rounded-md border border-gray-200 bg-white px-2.5 text-xs font-medium"
              >
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.code})
                  </option>
                ))}
              </select>
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setHistoryOpen(true)}
            className="h-8 text-xs font-semibold border-slate-200 bg-white hover:bg-sky-50 hover:text-sky-700 hover:border-sky-300 hover:shadow-xs transition-all cursor-pointer"
          >
            <History className="h-3.5 w-3.5 mr-1" /> Recent ({recentOrders.length})
          </Button>

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={loadPosData}
            disabled={loading}
            title="Refresh catalog"
            className="h-8 w-8 border-slate-200 bg-white hover:bg-sky-50 hover:text-sky-700 hover:border-sky-300 hover:shadow-xs transition-all cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </Card>

      {/* Main 2-Column POS Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Search, Categories & Product Grid */}
        <Card className="lg:col-span-7 xl:col-span-8 p-4 bg-white border border-gray-200 shadow-xs space-y-3">
          <div className="relative">
            <Barcode className="absolute left-3 top-2.5 h-4 w-4 text-sky-600" />
            <Input
              ref={searchInputRef}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleBarcodeEnter}
              placeholder="Scan SKU / barcode or search product name (press Enter to quick-add)..."
              className="pl-9 pr-9 h-10 text-sm"
            />
            <Search className="absolute right-3 top-3 h-4 w-4 text-gray-400" />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition-all duration-150 cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-sky-50 hover:text-sky-700 hover:border-sky-300 hover:shadow-xs'
                }`}
              >
                {cat === 'ALL' ? 'All Items' : cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5 max-h-[62vh] overflow-y-auto pr-1">
            {filteredProducts.map((p) => {
              const stock = getProductStock(p)
              const img = getFirstImage(p.images)
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => addToCart(p)}
                  disabled={stock <= 0}
                  className={`text-left rounded-xl border p-2.5 transition flex flex-col justify-between gap-2 cursor-pointer ${
                    stock <= 0
                      ? 'bg-gray-50 border-gray-200 opacity-50 cursor-not-allowed'
                      : 'bg-white border-gray-200 hover:border-sky-400 hover:shadow-xs'
                  }`}
                >
                  <div className="aspect-square w-full rounded-lg bg-gray-100 overflow-hidden flex items-center justify-center">
                    {img ? (
                      <img
                        src={img}
                        alt={p.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ShoppingCart className="h-6 w-6 text-gray-300" />
                    )}
                  </div>
                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-gray-900 line-clamp-2 leading-snug">
                      {p.name}
                    </div>
                    {p.sku && (
                      <div className="text-[10px] font-mono text-gray-400 truncate">
                        SKU: {p.sku}
                      </div>
                    )}
                    <div className="flex items-center justify-between pt-0.5">
                      <span className="text-xs font-bold text-sky-700">
                        ৳{p.price.toLocaleString()}
                      </span>
                      <Badge
                        variant={stock > 0 ? 'secondary' : 'destructive'}
                        className="text-[10px] px-1.5 py-0"
                      >
                        {stock > 0 ? `${stock} left` : 'Out'}
                      </Badge>
                    </div>
                  </div>
                </button>
              )
            })}
            {filteredProducts.length === 0 && (
              <div className="col-span-full py-12 text-center text-xs text-gray-400">
                No products match your search.
              </div>
            )}
          </div>
        </Card>

        {/* Right: Desktop Cart & Checkout (Hidden on mobile; shown in floating drawer instead) */}
        <Card className="hidden lg:block lg:col-span-5 xl:col-span-4 p-4 bg-white border border-gray-200 shadow-xs sticky top-4">
          {cartCheckoutContent}
        </Card>
      </div>

      {/* Mobile Floating Cart Button */}
      <button
        type="button"
        onClick={() => setMobileCartOpen(true)}
        aria-label="Open POS Order Cart"
        className="lg:hidden fixed bottom-5 right-5 z-40 flex items-center gap-2.5 rounded-full bg-sky-600 hover:bg-sky-700 active:scale-95 text-white shadow-xl border-2 border-white px-4 py-3 transition-all cursor-pointer"
      >
        <div className="relative">
          <ShoppingCart className="h-5 w-5" />
          <span className="absolute -top-2 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center shadow-xs">
            {totalCartItems}
          </span>
        </div>
        <div className="flex flex-col items-start leading-tight text-left">
          <span className="text-[10px] font-medium text-sky-100">Order Cart</span>
          <span className="text-xs font-extrabold">৳{estimatedTotal.toLocaleString()}</span>
        </div>
      </button>

      {/* Mobile Order & Checkout Drawer (Bottom Sheet) */}
      <Sheet open={mobileCartOpen} onOpenChange={setMobileCartOpen}>
        <SheetContent
          side="bottom"
          className="lg:hidden max-h-[88vh] overflow-y-auto rounded-t-2xl p-4 sm:p-5 bg-white"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>POS Current Sale &amp; Checkout</SheetTitle>
          </SheetHeader>
          {cartCheckoutContent}
        </SheetContent>
      </Sheet>

      {/* Receipt Modal */}
      <Dialog open={Boolean(activeReceipt)} onOpenChange={(o) => !o && setActiveReceipt(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              Sale Completed
            </DialogTitle>
            <DialogDescription className="text-xs">
              Receipt #{activeReceipt?.orderNumber}
            </DialogDescription>
          </DialogHeader>

          {activeReceipt && (
            <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-4 font-mono text-xs space-y-2">
              <div className="text-center font-bold text-sm">IN-STORE POS RECEIPT</div>
              <div className="text-center text-[11px] text-gray-500">
                {new Date(activeReceipt.createdAt).toLocaleString()}
              </div>
              <div className="border-t border-dashed border-gray-300 pt-2 space-y-0.5 text-[11px]">
                <div>Customer: {activeReceipt.customerName}</div>
                <div>Payment: {activeReceipt.paymentMethod}</div>
                <div>Cashier: {activeReceipt.cashier}</div>
              </div>
              <div className="border-t border-dashed border-gray-300 pt-2 space-y-1">
                {activeReceipt.items.map((it) => (
                  <div key={it.id} className="flex justify-between">
                    <span>
                      {it.name} ×{it.quantity}
                    </span>
                    <span>৳{(it.price * it.quantity).toLocaleString()}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-dashed border-gray-300 pt-2 space-y-0.5">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>৳{activeReceipt.subtotal.toLocaleString()}</span>
                </div>
                {activeReceipt.discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount</span>
                    <span>-৳{activeReceipt.discount.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-sm pt-1">
                  <span>TOTAL</span>
                  <span>৳{activeReceipt.total.toLocaleString()}</span>
                </div>
                {activeReceipt.changeDue > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Change</span>
                    <span>৳{activeReceipt.changeDue.toLocaleString()}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setActiveReceipt(null)}
              className="h-9 text-xs"
            >
              New Sale
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => activeReceipt && handlePrintReceipt(activeReceipt)}
              className="h-9 text-xs bg-sky-600 hover:bg-sky-700 text-white font-bold"
            >
              <Printer className="h-3.5 w-3.5 mr-1.5" /> Print Receipt
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Recent POS Sales Modal */}
      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base">Recent POS Sales</DialogTitle>
            <DialogDescription className="text-xs">
              Latest counter transactions
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {recentOrders.length === 0 ? (
              <div className="py-8 text-center text-xs text-gray-400">
                No POS sales recorded yet.
              </div>
            ) : (
              recentOrders.map((ord) => (
                <div
                  key={ord.id}
                  className="flex items-center justify-between p-3 rounded-lg border border-gray-200 text-xs"
                >
                  <div>
                    <div className="font-bold text-gray-900">{ord.orderNumber}</div>
                    <div className="text-gray-500">
                      {ord.recipientName} • {ord.paymentMethod} •{' '}
                      {new Date(ord.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sky-700">
                      ৳{Number(ord.total || 0).toLocaleString()}
                    </span>
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      className="h-7 w-7"
                      onClick={() => {
                        setHistoryOpen(false)
                        setActiveReceipt({
                          orderNumber: ord.orderNumber,
                          createdAt: ord.createdAt,
                          cashier: 'POS Staff',
                          customerName: ord.recipientName || 'Walk-in Customer',
                          customerPhone: ord.phone || '',
                          paymentMethod: ord.paymentMethod,
                          subtotal: ord.subtotal,
                          discount: ord.discount || 0,
                          couponCode: ord.couponCode,
                          total: ord.total,
                          cashReceived: ord.total,
                          changeDue: 0,
                          items: ord.items || [],
                        })
                      }}
                    >
                      <Printer className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
