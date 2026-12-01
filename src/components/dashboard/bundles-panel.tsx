'use client'

import React, { useState, useEffect } from 'react'
import {
  Package,
  Plus,
  Edit2,
  Trash2,
  ExternalLink,
  Copy,
  Check,
  Sparkles,
  Layers,
  Percent,
  Sliders,
  AlertCircle,
  Eye,
  RefreshCw,
  X,
  ChevronRight,
  Info,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  BundleConfig,
  BundleVariantOption,
  BundleDiscountTier,
} from '@/types/bundle'
import {
  DEFAULT_ATTAR_VARIANTS,
  DEFAULT_ATTAR_TIERS,
} from '@/lib/bundle-defaults'
import { copyToClipboard } from '@/lib/clipboard'
import { toast } from 'sonner'

interface BundlesPanelProps {
  user: any
}

export function BundlesPanel({ user }: BundlesPanelProps) {
  const [configs, setConfigs] = useState<BundleConfig[]>([])
  const [categories, setCategories] = useState<{ id: string; name: string; slug: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingConfig, setEditingConfig] = useState<BundleConfig | null>(null)
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null)

  // Form State
  const [formTitle, setFormTitle] = useState('')
  const [formSlug, setFormSlug] = useState('')
  const [formSubtitle, setFormSubtitle] = useState('')
  const [formBanner, setFormBanner] = useState('')
  const [formIsActive, setFormIsActive] = useState(true)
  const [formUnitName, setFormUnitName] = useState('ml')
  const [formUnitSingular, setFormUnitSingular] = useState('Bottle')
  const [formUnitPlural, setFormUnitPlural] = useState('Bottles')
  const [formMinItems, setFormMinItems] = useState(3)
  const [formMaxItems, setFormMaxItems] = useState<number | ''>(12)
  const [formMinOrderAmount, setFormMinOrderAmount] = useState<number | ''>(0)
  const [formCategorySlug, setFormCategorySlug] = useState('')
  const [formSelectionMode, setFormSelectionMode] = useState<'CATEGORY' | 'MANUAL'>('CATEGORY')
  const [formVariants, setFormVariants] = useState<BundleVariantOption[]>(DEFAULT_ATTAR_VARIANTS)
  const [formTiers, setFormTiers] = useState<BundleDiscountTier[]>(DEFAULT_ATTAR_TIERS)
  const [submitting, setSubmitting] = useState(false)

  // Fetch all bundle configurations
  const fetchConfigs = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/bundles/manage')
      const data = await res.json()
      if (data.ok && Array.isArray(data.configs)) {
        setConfigs(data.configs)
      } else {
        toast.error(data.error || 'Failed to load bundles')
      }
    } catch {
      toast.error('Network error loading bundle campaigns')
    } finally {
      setLoading(false)
    }
  }

  // Fetch categories for mapping
  const fetchCategories = async () => {
    try {
      const res = await fetch('/api/categories?flat=true')
      const data = await res.json()
      if (Array.isArray(data.categories)) {
        setCategories(data.categories)
      }
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    fetchConfigs()
    fetchCategories()
  }, [])

  // Open Create Modal
  const handleOpenCreate = () => {
    setEditingConfig(null)
    setFormTitle('')
    setFormSlug('')
    setFormSubtitle('Build your signature package with GP Flexiplan style choices and unlock volume discounts!')
    setFormBanner('https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=1200&q=80')
    setFormIsActive(true)
    setFormUnitName('ml')
    setFormUnitSingular('Bottle')
    setFormUnitPlural('Bottles')
    setFormMinItems(3)
    setFormMaxItems(12)
    setFormMinOrderAmount(0)
    setFormCategorySlug('attar')
    setFormSelectionMode('CATEGORY')
    setFormVariants([...DEFAULT_ATTAR_VARIANTS])
    setFormTiers([...DEFAULT_ATTAR_TIERS])
    setModalOpen(true)
  }

  // Open Edit Modal
  const handleOpenEdit = (config: BundleConfig) => {
    setEditingConfig(config)
    setFormTitle(config.title)
    setFormSlug(config.slug)
    setFormSubtitle(config.subtitle || '')
    setFormBanner(config.bannerImage || '')
    setFormIsActive(config.isActive)
    setFormUnitName(config.unitName || 'ml')
    setFormUnitSingular(config.unitSingular || 'Bottle')
    setFormUnitPlural(config.unitPlural || 'Bottles')
    setFormMinItems(config.minItems || 3)
    setFormMaxItems(config.maxItems || '')
    setFormMinOrderAmount(config.minOrderAmount || 0)
    setFormCategorySlug(config.categorySlug || '')
    setFormSelectionMode(config.productSelectionMode || 'CATEGORY')
    setFormVariants(config.variants && config.variants.length > 0 ? [...config.variants] : [...DEFAULT_ATTAR_VARIANTS])
    setFormTiers(config.tiers && config.tiers.length > 0 ? [...config.tiers] : [...DEFAULT_ATTAR_TIERS])
    setModalOpen(true)
  }

  // Quick Preset Handlers
  const applyPreset = (presetType: 'attar' | 'dry-fruits' | 'tea' | 'clothing') => {
    if (presetType === 'attar') {
      setFormTitle('Custom Attar Box Builder')
      setFormSlug('attar-flexiplan')
      setFormSubtitle('Select your favorite perfume oil flavors and bottle sizes')
      setFormUnitName('ml')
      setFormUnitSingular('Bottle')
      setFormUnitPlural('Bottles')
      setFormCategorySlug('attar')
      setFormVariants([
        { key: '3ml', label: '3ml Pocket', unitValue: 3, priceMultiplier: 1.0, isDefault: true, badge: 'Popular' },
        { key: '6ml', label: '6ml Standard', unitValue: 6, priceMultiplier: 1.85, badge: 'Best Value' },
        { key: '9ml', label: '9ml Royal', unitValue: 9, priceMultiplier: 2.65, badge: 'Collector' },
      ])
      setFormTiers([
        { minItems: 3, discountPercent: 5, tierName: 'Discovery Trio', badge: '5% OFF' },
        { minItems: 5, discountPercent: 10, tierName: 'Connoisseur Set', badge: '10% OFF', perksNotice: '+ Free Gift Box' },
        { minItems: 8, discountPercent: 15, tierName: 'Royal Collection', badge: '15% OFF', perksNotice: '+ Free Delivery' },
      ])
    } else if (presetType === 'dry-fruits') {
      setFormTitle('Custom Dry Fruits Mix Box')
      setFormSlug('dry-fruits-bundle')
      setFormSubtitle('Build your premium nut & dry fruit wellness package')
      setFormUnitName('g')
      setFormUnitSingular('Pack')
      setFormUnitPlural('Packs')
      setFormCategorySlug('groceries')
      setFormVariants([
        { key: '250g', label: '250g Snack', unitValue: 250, priceMultiplier: 1.0, isDefault: true },
        { key: '500g', label: '500g Family', unitValue: 500, priceMultiplier: 1.9, badge: 'Save ৳50' },
        { key: '1kg', label: '1kg Jumbo', unitValue: 1000, priceMultiplier: 3.6, badge: 'Best Value' },
      ])
      setFormTiers([
        { minItems: 2, discountPercent: 5, tierName: 'Healthy Duo', badge: '5% OFF' },
        { minItems: 4, discountPercent: 10, tierName: 'Family Feast', badge: '10% OFF' },
      ])
    } else if (presetType === 'tea') {
      setFormTitle('Craft Your Tea Collection')
      setFormSlug('artisan-tea-pack')
      setFormSubtitle('Select premium tea blends and canister weights')
      setFormUnitName('g')
      setFormUnitSingular('Canister')
      setFormUnitPlural('Canisters')
      setFormCategorySlug('groceries')
      setFormVariants([
        { key: '100g', label: '100g Pouch', unitValue: 100, priceMultiplier: 1.0, isDefault: true },
        { key: '250g', label: '250g Tin', unitValue: 250, priceMultiplier: 2.2, badge: 'Tin Box' },
      ])
      setFormTiers([
        { minItems: 3, discountPercent: 7, tierName: 'Tea Tasting Trio', badge: '7% OFF' },
        { minItems: 5, discountPercent: 12, tierName: 'Master Brewer Pack', badge: '12% OFF' },
      ])
    }
    toast.success(`Applied ${presetType.toUpperCase()} preset values!`)
  }

  // Variant Pills helpers
  const handleAddVariant = () => {
    setFormVariants((prev) => [
      ...prev,
      {
        key: `var-${Date.now()}`,
        label: 'New Size',
        unitValue: 5,
        priceMultiplier: 1.5,
      },
    ])
  }

  const handleUpdateVariant = (index: number, field: keyof BundleVariantOption, val: any) => {
    setFormVariants((prev) => {
      const copy = [...prev]
      copy[index] = { ...copy[index], [field]: val }
      return copy
    })
  }

  const handleRemoveVariant = (index: number) => {
    if (formVariants.length <= 1) {
      toast.error('Must keep at least 1 variant pill')
      return
    }
    setFormVariants((prev) => prev.filter((_, i) => i !== index))
  }

  // Tier helpers
  const handleAddTier = () => {
    const nextMin = formTiers.length > 0 ? formTiers[formTiers.length - 1].minItems + 2 : 3
    const nextDisc = formTiers.length > 0 ? formTiers[formTiers.length - 1].discountPercent + 5 : 5
    setFormTiers((prev) => [
      ...prev,
      {
        minItems: nextMin,
        discountPercent: nextDisc,
        tierName: `Tier ${prev.length + 1}`,
        badge: `${nextDisc}% OFF`,
      },
    ])
  }

  const handleUpdateTier = (index: number, field: keyof BundleDiscountTier, val: any) => {
    setFormTiers((prev) => {
      const copy = [...prev]
      copy[index] = { ...copy[index], [field]: val }
      return copy
    })
  }

  const handleRemoveTier = (index: number) => {
    setFormTiers((prev) => prev.filter((_, i) => i !== index))
  }

  // Save / Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formTitle.trim()) {
      toast.error('Title is required')
      return
    }
    if (formVariants.length === 0) {
      toast.error('At least 1 variant pill (e.g. 3ml) is required')
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        id: editingConfig?.id,
        title: formTitle,
        slug: formSlug || formTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        subtitle: formSubtitle,
        bannerImage: formBanner,
        isActive: formIsActive,
        unitName: formUnitName,
        unitSingular: formUnitSingular,
        unitPlural: formUnitPlural,
        minItems: Number(formMinItems) || 1,
        maxItems: formMaxItems ? Number(formMaxItems) : null,
        minOrderAmount: formMinOrderAmount ? Number(formMinOrderAmount) : 0,
        categorySlug: formCategorySlug,
        productSelectionMode: formSelectionMode,
        variants: formVariants,
        tiers: formTiers,
      }

      const method = editingConfig ? 'PUT' : 'POST'
      const res = await fetch('/api/bundles/manage', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()

      if (data.ok) {
        toast.success(editingConfig ? 'Bundle updated successfully!' : 'Bundle builder created!')
        setModalOpen(false)
        fetchConfigs()
      } else {
        toast.error(data.error || 'Failed to save bundle configuration')
      }
    } catch {
      toast.error('Error saving bundle configuration')
    } finally {
      setSubmitting(false)
    }
  }

  // Delete
  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Are you sure you want to delete "${title}"?`)) return
    try {
      const res = await fetch(`/api/bundles/manage?id=${id}`, { method: 'DELETE' })
      const data = await res.json()
      if (data.ok) {
        toast.success('Bundle deleted')
        setConfigs((prev) => prev.filter((c) => c.id !== id))
      } else {
        toast.error(data.error || 'Failed to delete bundle')
      }
    } catch {
      toast.error('Network error deleting bundle')
    }
  }

  // Copy customer URL
  const handleCopyLink = async (slug: string) => {
    const url = `${window.location.origin}/flexi-box/${slug}`
    const success = await copyToClipboard(url)
    if (success) {
      setCopiedSlug(slug)
      toast.success('Customer builder link copied to clipboard!')
      setTimeout(() => setCopiedSlug(null), 2500)
    } else {
      toast.error('Failed to copy. Please copy manually.')
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Banner Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-sky-600 via-sky-700 to-indigo-800 text-white p-5 sm:p-6 rounded-2xl shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-white/20 rounded-lg backdrop-blur-xs">
              <Sparkles className="h-5 w-5 text-sky-200" />
            </span>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight">
              Flexible Package Builders (GP Flexiplan Style)
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-sky-100 max-w-2xl leading-relaxed">
            Create custom mix-and-match bundle builders. Customers pick their flavors, sizes (3ml, 6ml, 9ml),
            and quantities with real-time dynamic pricing and unlocked discount tiers.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            onClick={fetchConfigs}
            variant="outline"
            size="sm"
            className="border-white/30 text-white bg-white/10 hover:bg-white/20 text-xs font-semibold"
          >
            <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          <Button
            onClick={handleOpenCreate}
            size="sm"
            className="bg-white text-sky-700 hover:bg-sky-50 shadow-sm text-xs font-bold"
          >
            <Plus className="h-4 w-4 mr-1.5" />
            Create Bundle
          </Button>
        </div>
      </div>

      {/* Campaigns List Card */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-sky-600" />
            <h3 className="text-sm font-bold text-slate-800">
              Active Package Campaigns ({configs.length})
            </h3>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            100% Config-Driven Architecture
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500">
            <RefreshCw className="h-6 w-6 animate-spin mx-auto text-sky-600 mb-2" />
            Loading bundle configurations...
          </div>
        ) : configs.length === 0 ? (
          <div className="p-12 text-center">
            <Package className="h-10 w-10 text-slate-300 mx-auto mb-3" />
            <h4 className="text-sm font-bold text-slate-700">No Bundle Campaigns Yet</h4>
            <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
              Create your first package builder for Attar / Perfume Oils with 3ml, 6ml, 9ml volume pills.
            </p>
            <Button onClick={handleOpenCreate} size="sm" className="mt-4 bg-sky-600 hover:bg-sky-700 text-white text-xs">
              <Plus className="h-3.5 w-3.5 mr-1.5" />
              Build Attar Flexi-Box
            </Button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {configs.map((bundle) => {
              const customerUrl = `/flexi-box/${bundle.slug}`
              return (
                <div
                  key={bundle.id}
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/60 transition"
                >
                  <div className="flex items-start gap-4">
                    {bundle.bannerImage ? (
                      <img
                        src={bundle.bannerImage}
                        alt={bundle.title}
                        className="w-16 h-16 object-cover rounded-xl border border-sky-100 shrink-0 bg-slate-100 shadow-2xs"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center shrink-0 text-sky-600">
                        <Package className="h-7 w-7" />
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm font-bold text-slate-900">{bundle.title}</h4>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                            bundle.isActive
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}
                        >
                          {bundle.isActive ? 'Active' : 'Draft'}
                        </span>
                        <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                          Slug: <code className="text-sky-700 font-bold">{bundle.slug}</code>
                        </span>
                      </div>

                      {bundle.subtitle && (
                        <p className="text-xs text-slate-500 line-clamp-1">{bundle.subtitle}</p>
                      )}

                      <div className="flex items-center gap-3 text-xs text-slate-600 pt-1 flex-wrap">
                        <span className="inline-flex items-center gap-1 font-medium bg-sky-50 text-sky-700 px-2 py-0.5 rounded-md border border-sky-100">
                          <Sliders className="h-3 w-3" />
                          {bundle.variants?.length || 0} Size Pills ({bundle.variants?.map((v) => v.label).join(', ')})
                        </span>

                        <span className="inline-flex items-center gap-1 font-medium bg-amber-50 text-amber-700 px-2 py-0.5 rounded-md border border-amber-100">
                          <Percent className="h-3 w-3" />
                          {bundle.tiers?.length || 0} Discount Tiers (Up to{' '}
                          {Math.max(...(bundle.tiers?.map((t) => t.discountPercent) || [0]))}% OFF)
                        </span>

                        <span className="text-[11px] text-slate-400">
                          Min: {bundle.minItems} {bundle.unitPlural} {bundle.maxItems ? `• Max: ${bundle.maxItems}` : ''}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                    <Button
                      onClick={() => handleCopyLink(bundle.slug)}
                      variant="outline"
                      size="sm"
                      className="border-sky-200 text-sky-700 hover:bg-sky-50 text-xs h-8"
                      title="Copy Customer Builder Link"
                    >
                      {copiedSlug === bundle.slug ? (
                        <>
                          <Check className="h-3.5 w-3.5 mr-1 text-emerald-600" /> Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5 mr-1" /> Copy Link
                        </>
                      )}
                    </Button>

                    <a
                      href={customerUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-1 text-xs font-semibold h-8 px-3 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 transition"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Preview
                      <ExternalLink className="h-3 w-3 text-sky-500" />
                    </a>

                    <Button
                      onClick={() => handleOpenEdit(bundle)}
                      variant="outline"
                      size="sm"
                      className="border-slate-200 hover:border-sky-300 text-slate-700 text-xs h-8"
                    >
                      <Edit2 className="h-3.5 w-3.5 mr-1" />
                      Edit
                    </Button>

                    <Button
                      onClick={() => handleDelete(bundle.id, bundle.title)}
                      variant="outline"
                      size="sm"
                      className="border-red-100 text-red-600 hover:bg-red-50 text-xs h-8"
                      title="Delete bundle"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Campaign Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col my-auto overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200/80 bg-slate-50/70 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-sky-600 text-white rounded-xl shadow-xs">
                  <Package className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {editingConfig ? 'Edit Package Builder' : 'Create Flexible Package Builder'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Configure volume pills, validation rules, and Grameenphone Flexiplan-style tiered discounts.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Form Body */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-7">
              {/* Preset Quick Chooser */}
              {!editingConfig && (
                <div className="p-4 bg-sky-50/60 rounded-xl border border-sky-100 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-sky-900">
                    <Sparkles className="h-3.5 w-3.5 text-sky-600" />
                    <span>Quick Fill from Industry Presets:</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => applyPreset('attar')}
                      className="px-3 py-1.5 text-xs font-bold rounded-lg bg-white border border-sky-200 text-sky-800 hover:bg-sky-100 shadow-2xs transition"
                    >
                      🌸 Attar / Perfume Oils (3ml, 6ml, 9ml)
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset('dry-fruits')}
                      className="px-3 py-1.5 text-xs font-bold rounded-lg bg-white border border-sky-200 text-sky-800 hover:bg-sky-100 shadow-2xs transition"
                    >
                      🥜 Dry Fruits & Nuts (250g, 500g, 1kg)
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset('tea')}
                      className="px-3 py-1.5 text-xs font-bold rounded-lg bg-white border border-sky-200 text-sky-800 hover:bg-sky-100 shadow-2xs transition"
                    >
                      🍵 Artisan Tea Blends (100g, 250g)
                    </button>
                  </div>
                </div>
              )}

              {/* 1. General Info */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 border-b pb-1">
                  <Layers className="h-3.5 w-3.5 text-sky-500" />
                  1. Campaign General Settings
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs font-semibold text-slate-700">Package Title *</Label>
                    <Input
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      placeholder="e.g. Custom Attar Box Builder"
                      className="mt-1"
                      required
                    />
                  </div>

                  <div>
                    <Label className="text-xs font-semibold text-slate-700">URL Slug *</Label>
                    <Input
                      value={formSlug}
                      onChange={(e) => setFormSlug(e.target.value)}
                      placeholder="e.g. attar-flexiplan"
                      className="mt-1"
                    />
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Customer route will be: <code>/flexi-box/{formSlug || 'slug'}</code>
                    </p>
                  </div>
                </div>

                <div>
                  <Label className="text-xs font-semibold text-slate-700">Subtitle / Marketing Tagline</Label>
                  <Input
                    value={formSubtitle}
                    onChange={(e) => setFormSubtitle(e.target.value)}
                    placeholder="e.g. Select your favorite perfume oil fragrances & bottle sizes"
                    className="mt-1"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs font-semibold text-slate-700">Header Banner Image URL</Label>
                    <Input
                      value={formBanner}
                      onChange={(e) => setFormBanner(e.target.value)}
                      placeholder="https://images.unsplash.com/..."
                      className="mt-1"
                    />
                  </div>

                  <div className="flex items-center gap-3 pt-6">
                    <input
                      type="checkbox"
                      id="formIsActive"
                      checked={formIsActive}
                      onChange={(e) => setFormIsActive(e.target.checked)}
                      className="h-4 w-4 rounded text-sky-600 focus:ring-sky-500 border-sky-300"
                    />
                    <Label htmlFor="formIsActive" className="text-xs font-bold text-slate-800 cursor-pointer">
                      Campaign is Active (Visible to Customers)
                    </Label>
                  </div>
                </div>
              </div>

              {/* 2. Units & Product Source */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 border-b pb-1">
                  <Sliders className="h-3.5 w-3.5 text-sky-500" />
                  2. Units & Product Source
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <Label className="text-xs font-semibold text-slate-700">Unit Name</Label>
                    <Input
                      value={formUnitName}
                      onChange={(e) => setFormUnitName(e.target.value)}
                      placeholder="e.g. ml, g, pcs"
                      className="mt-1"
                    />
                    <p className="text-[10px] text-slate-400 mt-0.5">Used for total volume calculation</p>
                  </div>

                  <div>
                    <Label className="text-xs font-semibold text-slate-700">Singular Unit Label</Label>
                    <Input
                      value={formUnitSingular}
                      onChange={(e) => setFormUnitSingular(e.target.value)}
                      placeholder="e.g. Bottle, Pack, Jar"
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label className="text-xs font-semibold text-slate-700">Plural Unit Label</Label>
                    <Input
                      value={formUnitPlural}
                      onChange={(e) => setFormUnitPlural(e.target.value)}
                      placeholder="e.g. Bottles, Packs, Jars"
                      className="mt-1"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs font-semibold text-slate-700">Target Category</Label>
                    <select
                      value={formCategorySlug}
                      onChange={(e) => setFormCategorySlug(e.target.value)}
                      className="mt-1 w-full text-xs h-9 px-3 bg-white border border-sky-200 rounded-lg focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none"
                    >
                      <option value="">-- All Active Products / Any --</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.slug}>
                          {c.name} ({c.slug})
                        </option>
                      ))}
                    </select>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Products from this category will show as flavor/item cards
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs font-semibold text-slate-700">Min Items Required *</Label>
                      <Input
                        type="number"
                        min={1}
                        value={formMinItems}
                        onChange={(e) => setFormMinItems(parseInt(e.target.value) || 1)}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label className="text-xs font-semibold text-slate-700">Max Items per Box</Label>
                      <Input
                        type="number"
                        min={formMinItems}
                        value={formMaxItems}
                        onChange={(e) => setFormMaxItems(e.target.value ? parseInt(e.target.value) : '')}
                        placeholder="e.g. 12 (optional)"
                        className="mt-1"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. Interactive Variant Pill Options (GP Flexiplan Style) */}
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b pb-1">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-sky-500" />
                    3. Interactive Variant Pills (e.g. 3ml, 6ml, 9ml)
                  </h4>
                  <Button
                    type="button"
                    onClick={handleAddVariant}
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs border-sky-200 text-sky-700 hover:bg-sky-50"
                  >
                    <Plus className="h-3 w-3 mr-1" /> Add Size Pill
                  </Button>
                </div>

                <div className="space-y-2.5">
                  {formVariants.map((v, i) => (
                    <div
                      key={i}
                      className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/90 grid grid-cols-1 sm:grid-cols-6 gap-2.5 items-center"
                    >
                      <div className="sm:col-span-1">
                        <Label className="text-[11px] text-slate-500 font-semibold">Key (ID)</Label>
                        <Input
                          value={v.key}
                          onChange={(e) => handleUpdateVariant(i, 'key', e.target.value)}
                          placeholder="e.g. 3ml"
                          className="h-8 text-xs mt-0.5"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <Label className="text-[11px] text-slate-500 font-semibold">Pill Label</Label>
                        <Input
                          value={v.label}
                          onChange={(e) => handleUpdateVariant(i, 'label', e.target.value)}
                          placeholder="e.g. 3ml Pocket"
                          className="h-8 text-xs mt-0.5"
                        />
                      </div>

                      <div className="sm:col-span-1">
                        <Label className="text-[11px] text-slate-500 font-semibold">Vol/Value ({formUnitName})</Label>
                        <Input
                          type="number"
                          value={v.unitValue}
                          onChange={(e) => handleUpdateVariant(i, 'unitValue', parseFloat(e.target.value) || 0)}
                          placeholder="3"
                          className="h-8 text-xs mt-0.5"
                        />
                      </div>

                      <div className="sm:col-span-1">
                        <Label className="text-[11px] text-slate-500 font-semibold">Price Multiplier</Label>
                        <Input
                          type="number"
                          step="0.05"
                          value={v.priceMultiplier ?? 1.0}
                          onChange={(e) => handleUpdateVariant(i, 'priceMultiplier', parseFloat(e.target.value) || 1.0)}
                          placeholder="1.0"
                          className="h-8 text-xs mt-0.5"
                        />
                      </div>

                      <div className="sm:col-span-1 flex items-center justify-between gap-1 pt-3">
                        <Input
                          value={v.badge || ''}
                          onChange={(e) => handleUpdateVariant(i, 'badge', e.target.value)}
                          placeholder="Badge"
                          className="h-8 text-[11px] px-2"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveVariant(i)}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition"
                          title="Remove pill"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 4. Tiered Discount Rules */}
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b pb-1">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Percent className="h-3.5 w-3.5 text-sky-500" />
                    4. Dynamic Tiered Discounts
                  </h4>
                  <Button
                    type="button"
                    onClick={handleAddTier}
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs border-sky-200 text-sky-700 hover:bg-sky-50"
                  >
                    <Plus className="h-3 w-3 mr-1" /> Add Discount Tier
                  </Button>
                </div>

                <div className="space-y-2.5">
                  {formTiers.map((t, i) => (
                    <div
                      key={i}
                      className="p-3 bg-emerald-50/40 rounded-xl border border-emerald-200/70 grid grid-cols-1 sm:grid-cols-6 gap-2.5 items-center"
                    >
                      <div className="sm:col-span-1">
                        <Label className="text-[11px] text-emerald-800 font-semibold">Min Items</Label>
                        <Input
                          type="number"
                          value={t.minItems}
                          onChange={(e) => handleUpdateTier(i, 'minItems', parseInt(e.target.value) || 1)}
                          className="h-8 text-xs mt-0.5"
                        />
                      </div>

                      <div className="sm:col-span-1">
                        <Label className="text-[11px] text-emerald-800 font-semibold">Discount %</Label>
                        <Input
                          type="number"
                          value={t.discountPercent}
                          onChange={(e) => handleUpdateTier(i, 'discountPercent', parseFloat(e.target.value) || 0)}
                          className="h-8 text-xs mt-0.5 font-bold text-emerald-700"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <Label className="text-[11px] text-emerald-800 font-semibold">Tier Name</Label>
                        <Input
                          value={t.tierName}
                          onChange={(e) => handleUpdateTier(i, 'tierName', e.target.value)}
                          placeholder="e.g. Starter Trio"
                          className="h-8 text-xs mt-0.5"
                        />
                      </div>

                      <div className="sm:col-span-1">
                        <Label className="text-[11px] text-emerald-800 font-semibold">Badge</Label>
                        <Input
                          value={t.badge || ''}
                          onChange={(e) => handleUpdateTier(i, 'badge', e.target.value)}
                          placeholder="e.g. 5% OFF"
                          className="h-8 text-xs mt-0.5"
                        />
                      </div>

                      <div className="sm:col-span-1 flex items-center justify-between gap-1 pt-3">
                        <Input
                          value={t.perksNotice || ''}
                          onChange={(e) => handleUpdateTier(i, 'perksNotice', e.target.value)}
                          placeholder="Gift/Perk"
                          className="h-8 text-[11px] px-2"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveTier(i)}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition"
                          title="Remove tier"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </form>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
                className="text-xs"
              >
                Cancel
              </Button>

              <Button
                onClick={handleSubmit}
                disabled={submitting}
                className="bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs h-9 px-6 shadow-xs"
              >
                {submitting ? 'Saving...' : editingConfig ? 'Save Changes' : 'Create Package Campaign'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

