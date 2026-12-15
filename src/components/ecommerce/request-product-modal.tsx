'use client'

import React, { useEffect, useState, useRef } from 'react'
import {
  PackageSearch,
  Upload,
  X,
  Loader2,
  CheckCircle2,
  ImagePlus,
  Send,
  LogIn,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { useStore } from '@/lib/store'

interface RequestProductModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialProductName?: string
  onSubmitted?: () => void
}

export function RequestProductModal({
  open,
  onOpenChange,
  initialProductName = '',
  onSubmitted,
}: RequestProductModalProps) {
  const user = useStore((s) => s.user)
  const openAuth = useStore((s) => s.openAuth)
  const navigate = useStore((s) => s.navigate)

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [productName, setProductName] = useState(initialProductName)
  const [brand, setBrand] = useState('')
  const [category, setCategory] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [budgetPrice, setBudgetPrice] = useState('')
  const [referenceUrl, setReferenceUrl] = useState('')
  const [details, setDetails] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [images, setImages] = useState<string[]>([])

  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submittedSuccess, setSubmittedSuccess] = useState(false)

  useEffect(() => {
    if (open) {
      setSubmittedSuccess(false)
      if (initialProductName) {
        setProductName(initialProductName)
      }
      if (user) {
        setCustomerName((prev) => prev || user.name || '')
        setCustomerPhone((prev) => prev || user.phone || '')
        setCustomerEmail((prev) => prev || user.email || '')
      }
    }
  }, [open, initialProductName, user])

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return

    if (images.length + files.length > 5) {
      toast.error('You can upload up to 5 pictures per request')
      return
    }

    setUploading(true)
    try {
      const formData = new FormData()
      files.forEach((f) => formData.append('files', f))

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Failed to upload image')
      }
      setImages((prev) => [...prev, ...(data.urls || [])].slice(0, 5))
      toast.success('Picture uploaded')
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const removeImage = (idx: number) => {
    setImages((prev) => prev.filter((_, i) => i !== idx))
  }

  const resetForm = () => {
    setProductName('')
    setBrand('')
    setCategory('')
    setQuantity('1')
    setBudgetPrice('')
    setReferenceUrl('')
    setDetails('')
    setImages([])
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) {
      openAuth('login')
      return
    }

    if (productName.trim().length < 2) {
      toast.error('Please enter the product name you are looking for')
      return
    }
    if (details.trim().length < 5) {
      toast.error('Please describe the product specifications or details')
      return
    }
    if (!customerName.trim() || customerPhone.trim().length < 6) {
      toast.error('Please provide your name and valid phone number')
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/product-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productName: productName.trim(),
          brand: brand.trim() || null,
          category: category.trim() || null,
          quantity: Number(quantity) || 1,
          budgetPrice: budgetPrice ? Number(budgetPrice) : null,
          referenceUrl: referenceUrl.trim() || null,
          details: details.trim(),
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerEmail: customerEmail.trim() || null,
          images,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit product request')
      }

      toast.success('Product request submitted! Admin will review & confirm shortly.')
      setSubmittedSuccess(true)
      resetForm()
      onSubmitted?.()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to submit request')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-bold text-slate-900">
            <div className="w-8 h-8 rounded-lg bg-sky-100 text-sky-600 flex items-center justify-center">
              <PackageSearch className="w-4 h-4" />
            </div>
            Request a Product (Pre-Order / Sourcing)
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Can&apos;t find what you&apos;re looking for in our shop? Upload a picture and share the details — our team will source it and confirm your purchase request.
          </DialogDescription>
        </DialogHeader>

        {!user ? (
          <div className="py-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-sky-50 text-sky-600 flex items-center justify-center mx-auto">
              <LogIn className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900">Sign in to Request a Product</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Please login or create an account so you can upload pictures and track when Admin confirms your purchase request.
              </p>
            </div>
            <Button
              onClick={() => {
                onOpenChange(false)
                openAuth('login')
              }}
              className="bg-sky-600 hover:bg-sky-700 text-white text-xs px-5"
            >
              Login / Register Now
            </Button>
          </div>
        ) : submittedSuccess ? (
          <div className="py-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900">Request Submitted Successfully!</h3>
              <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                Our purchasing team has received your product request. You can track its confirmation status anytime from your <strong>Dashboard &rarr; Product Requests</strong>.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 flex-wrap pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSubmittedSuccess(false)}
                className="text-xs"
              >
                Submit Another Request
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  onOpenChange(false)
                  navigate({ name: 'dashboard', tab: 'product-requests' })
                }}
                className="bg-sky-600 hover:bg-sky-700 text-white text-xs"
              >
                Check Request Status
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2 space-y-1">
                <Label className="text-xs font-semibold text-slate-700">
                  Product Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="e.g., Sony WH-1000XM5 Wireless Headphones (Midnight Blue)"
                  className="h-9 text-xs"
                  required
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold text-slate-700">Brand (Optional)</Label>
                <Input
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="e.g., Sony, Apple, Nike"
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold text-slate-700">Category (Optional)</Label>
                <Input
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="e.g., Electronics, Fashion"
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold text-slate-700">Quantity Needed</Label>
                <Input
                  type="number"
                  min={1}
                  max={1000}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold text-slate-700">Target Budget (৳ BDT, Optional)</Label>
                <Input
                  type="number"
                  min={0}
                  value={budgetPrice}
                  onChange={(e) => setBudgetPrice(e.target.value)}
                  placeholder="e.g., 3500"
                  className="h-9 text-xs"
                />
              </div>
            </div>

            {/* Picture Upload Section */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold text-slate-700 flex items-center justify-between">
                <span>Product Pictures (Up to 5 images)</span>
                <span className="text-[11px] font-normal text-slate-400">{images.length}/5 uploaded</span>
              </Label>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                onChange={handleImageUpload}
                className="hidden"
              />

              <div className="flex flex-wrap gap-2.5 items-center">
                {images.map((url, idx) => (
                  <div
                    key={idx}
                    className="relative w-20 h-20 rounded-lg border border-slate-200 overflow-hidden bg-slate-50 group"
                  >
                    <img src={url} alt={`Request preview ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center opacity-90 hover:opacity-100 shadow-xs"
                      title="Remove picture"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}

                {images.length < 5 && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="w-24 h-20 rounded-lg border-2 border-dashed border-sky-300 bg-sky-50/50 hover:bg-sky-50 hover:border-sky-400 text-sky-700 flex flex-col items-center justify-center gap-1 transition cursor-pointer disabled:opacity-50"
                  >
                    {uploading ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <ImagePlus className="w-5 h-5" />
                    )}
                    <span className="text-[10px] font-semibold">
                      {uploading ? 'Uploading...' : 'Add Photo'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold text-slate-700">
                Product Details / Size / Color / Specs <span className="text-red-500">*</span>
              </Label>
              <Textarea
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Describe model number, size, color, variant, or any special requirement..."
                rows={3}
                className="text-xs resize-none"
                required
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold text-slate-700">Reference Link / URL (Optional)</Label>
              <Input
                value={referenceUrl}
                onChange={(e) => setReferenceUrl(e.target.value)}
                placeholder="https://example.com/product-link"
                className="h-9 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-slate-100">
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-slate-700">
                  Your Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="h-9 text-xs"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-slate-700">
                  Phone Number <span className="text-red-500">*</span>
                </Label>
                <Input
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="h-9 text-xs"
                  required
                />
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenChange(false)}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={submitting || uploading}
                className="bg-sky-600 hover:bg-sky-700 text-white text-xs gap-1.5"
              >
                {submitting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                Submit Product Request
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
