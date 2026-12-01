'use client'

import React, { useState, useEffect } from 'react'
import {
  Award,
  Plus,
  Search,
  CheckCircle2,
  Trash2,
  Edit,
  ExternalLink,
  Sparkles,
  Loader2,
  AlertCircle,
  Image as ImageIcon,
  Boxes,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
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
import { toast } from 'sonner'

export interface BrandData {
  id: string
  name: string
  slug: string
  logo?: string | null
  description?: string | null
  website?: string | null
  isFeatured: boolean
  status: string
  productCount?: number
  createdAt: string
}

export function BrandsPanel() {
  const [brands, setBrands] = useState<BrandData[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [editingBrand, setEditingBrand] = useState<BrandData | null>(null)

  // Form state
  const [name, setName] = useState('')
  const [logo, setLogo] = useState('')
  const [description, setDescription] = useState('')
  const [website, setWebsite] = useState('')
  const [isFeatured, setIsFeatured] = useState(false)
  const [status, setStatus] = useState('ACTIVE')

  const fetchBrands = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/brands?all=true')
      const data = await res.json()
      if (data.ok && Array.isArray(data.brands)) {
        setBrands(data.brands)
      }
    } catch {
      toast.error('Failed to load brands')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchBrands()
  }, [])

  const resetForm = () => {
    setName('')
    setLogo('')
    setDescription('')
    setWebsite('')
    setIsFeatured(false)
    setStatus('ACTIVE')
    setEditingBrand(null)
  }

  const handleOpenCreateModal = () => {
    resetForm()
    setModalOpen(true)
  }

  const handleOpenEditModal = (brand: BrandData) => {
    setEditingBrand(brand)
    setName(brand.name)
    setLogo(brand.logo || '')
    setDescription(brand.description || '')
    setWebsite(brand.website || '')
    setIsFeatured(Boolean(brand.isFeatured))
    setStatus(brand.status || 'ACTIVE')
    setModalOpen(true)
  }

  const handleSaveBrand = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      toast.error('Please enter a brand name')
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        name: name.trim(),
        logo: logo.trim() || null,
        description: description.trim() || null,
        website: website.trim() || null,
        isFeatured,
        status,
      }

      const url = editingBrand ? `/api/brands/${editingBrand.id}` : '/api/brands'
      const method = editingBrand ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()

      if (!res.ok) {
        toast.error(data.error || 'Failed to save brand')
        return
      }

      toast.success(editingBrand ? 'Brand updated successfully!' : 'Brand created successfully!')
      setModalOpen(false)
      resetForm()
      fetchBrands()
    } catch {
      toast.error('Network error saving brand')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteBrand = async (brand: BrandData) => {
    if (!confirm(`Are you sure you want to delete brand "${brand.name}"?`)) return

    try {
      const res = await fetch(`/api/brands/${brand.id}`, { method: 'DELETE' })
      const data = await res.json()
      if (res.ok) {
        toast.success(data.message || 'Brand deleted')
        fetchBrands()
      } else {
        toast.error(data.error || 'Failed to delete brand')
      }
    } catch {
      toast.error('Error deleting brand')
    }
  }

  const filteredBrands = brands.filter((b) => {
    const q = searchQuery.toLowerCase().trim()
    if (!q) return true
    return (
      b.name.toLowerCase().includes(q) ||
      (b.description && b.description.toLowerCase().includes(q)) ||
      (b.website && b.website.toLowerCase().includes(q))
    )
  })

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-gradient-to-r from-sky-800 via-sky-700 to-indigo-900 rounded-2xl p-6 text-white shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-white/10 backdrop-blur-md">
                <Award className="h-6 w-6 text-sky-200" />
              </span>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Brand Management</h1>
            </div>
            <p className="text-xs sm:text-sm text-sky-100 max-w-xl">
              Manage product brands, official manufacturer logos, and featured brand showcases across the marketplace.
            </p>
          </div>
          <Button
            onClick={handleOpenCreateModal}
            className="bg-white text-sky-800 hover:bg-sky-50 font-bold shadow-sm self-start md:self-auto shrink-0"
          >
            <Plus className="h-4 w-4 mr-1.5" /> Add New Brand
          </Button>
        </div>
      </div>

      {/* Search & Stats Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative max-w-md w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search brand by name, description or website..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-10 bg-white border-gray-200 rounded-xl text-xs sm:text-sm"
          />
        </div>
        <div className="flex items-center gap-3 text-xs text-gray-500 font-medium self-end sm:self-auto">
          <span>Total Brands: <strong className="text-gray-900">{brands.length}</strong></span>
          <span>•</span>
          <span>Featured: <strong className="text-sky-600">{brands.filter((b) => b.isFeatured).length}</strong></span>
        </div>
      </div>

      {/* Brands Table Card */}
      <Card className="rounded-2xl border-gray-200 overflow-hidden shadow-xs">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center text-gray-400 gap-2">
            <Loader2 className="h-7 w-7 animate-spin text-sky-600" />
            <p className="text-xs">Loading brands...</p>
          </div>
        ) : filteredBrands.length === 0 ? (
          <div className="py-16 text-center text-gray-400 space-y-2">
            <Award className="h-10 w-10 mx-auto text-gray-300" />
            <p className="text-sm font-semibold text-gray-600">No brands found</p>
            <p className="text-xs text-gray-400">
              {searchQuery ? `No brands matching "${searchQuery}"` : 'Click "Add New Brand" to create one.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-gray-50">
                <TableRow>
                  <TableHead className="text-xs font-bold w-16">Logo</TableHead>
                  <TableHead className="text-xs font-bold">Brand Name</TableHead>
                  <TableHead className="text-xs font-bold">Products</TableHead>
                  <TableHead className="text-xs font-bold">Website</TableHead>
                  <TableHead className="text-xs font-bold">Featured</TableHead>
                  <TableHead className="text-xs font-bold">Status</TableHead>
                  <TableHead className="text-xs font-bold text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredBrands.map((brand) => (
                  <TableRow key={brand.id} className="hover:bg-gray-50/70 transition">
                    {/* Logo */}
                    <TableCell>
                      <div className="w-10 h-10 rounded-lg border border-gray-200 bg-white overflow-hidden flex items-center justify-center p-1">
                        {brand.logo ? (
                          <img
                            src={brand.logo}
                            alt={brand.name}
                            className="w-full h-full object-contain"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none'
                            }}
                          />
                        ) : (
                          <Award className="h-5 w-5 text-sky-600" />
                        )}
                      </div>
                    </TableCell>

                    {/* Brand Name & Slug */}
                    <TableCell>
                      <div>
                        <span className="font-bold text-gray-900 text-xs sm:text-sm">{brand.name}</span>
                        {brand.description && (
                          <p className="text-[11px] text-gray-500 line-clamp-1 max-w-sm">{brand.description}</p>
                        )}
                      </div>
                    </TableCell>

                    {/* Product count */}
                    <TableCell>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full">
                        <Boxes className="h-3 w-3 text-slate-500" />
                        {brand.productCount ?? 0}
                      </span>
                    </TableCell>

                    {/* Website */}
                    <TableCell className="text-xs text-gray-500">
                      {brand.website ? (
                        <a
                          href={brand.website.startsWith('http') ? brand.website : `https://${brand.website}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sky-600 hover:underline flex items-center gap-1 font-medium"
                        >
                          Visit <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </TableCell>

                    {/* Featured */}
                    <TableCell>
                      {brand.isFeatured ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                          <Sparkles className="h-3 w-3 text-amber-600" /> Featured
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400">Regular</span>
                      )}
                    </TableCell>

                    {/* Status */}
                    <TableCell>
                      <Badge
                        variant="secondary"
                        className={
                          brand.status === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px]'
                            : 'bg-gray-100 text-gray-600 border-gray-200 text-[10px]'
                        }
                      >
                        {brand.status}
                      </Badge>
                    </TableCell>

                    {/* Actions */}
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenEditModal(brand)}
                          className="h-8 px-2 text-sky-700 hover:bg-sky-50"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteBrand(brand)}
                          className="h-8 px-2 text-red-600 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      {/* Create / Edit Brand Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-gray-900 flex items-center gap-2">
              <Award className="h-5 w-5 text-sky-600" />
              {editingBrand ? `Edit Brand: ${editingBrand.name}` : 'Create New Brand'}
            </DialogTitle>
            <DialogDescription className="text-xs text-gray-500">
              Provide official brand details, logo image URL, and website to feature in product catalog.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveBrand} className="space-y-4 py-2">
            {/* Brand Name */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-gray-900">Brand Name *</Label>
              <Input
                type="text"
                placeholder="e.g. Sony, Apple, Samsung, Al-Haramain"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="h-9 text-xs"
              />
            </div>

            {/* Logo URL */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-gray-900">Brand Logo URL</Label>
              <Input
                type="url"
                placeholder="https://example.com/logo.png"
                value={logo}
                onChange={(e) => setLogo(e.target.value)}
                className="h-9 text-xs"
              />
            </div>

            {/* Website URL */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-gray-900">Official Website URL</Label>
              <Input
                type="text"
                placeholder="https://brand.com"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="h-9 text-xs"
              />
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-gray-900">Short Description</Label>
              <Textarea
                placeholder="Brief summary about the brand, warranty promises, or origin..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                className="text-xs"
              />
            </div>

            {/* Featured Switch */}
            <div className="flex items-center justify-between p-3 rounded-xl border border-gray-100 bg-gray-50/70">
              <div>
                <Label className="text-xs font-bold text-gray-900">Featured Brand</Label>
                <p className="text-[11px] text-gray-500">Highlight in brand filter and top brand carousels.</p>
              </div>
              <Switch checked={isFeatured} onCheckedChange={setIsFeatured} />
            </div>

            {/* Status Select */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-gray-900">Status</Label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full h-9 rounded-md border border-gray-200 bg-white px-3 text-xs"
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
              </select>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setModalOpen(false)}
                disabled={submitting}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={submitting}
                className="bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Saving...
                  </>
                ) : editingBrand ? (
                  'Update Brand'
                ) : (
                  'Create Brand'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
