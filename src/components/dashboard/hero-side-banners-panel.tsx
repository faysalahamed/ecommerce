'use client'

import React, { useEffect, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit,
  Flame,
  Gift,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Truck,
  X,
  Zap,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useStore } from '@/lib/store'
import {
  DEFAULT_HERO_SIDE_BANNERS,
  type HeroSideBanner,
} from '@/lib/promo-config'

const GRADIENT_PRESETS = [
  { label: 'Sky → Cyan', value: 'from-sky-600 to-cyan-600' },
  { label: 'Deep Sky', value: 'from-sky-800 to-sky-950' },
  { label: 'Emerald → Teal', value: 'from-emerald-600 to-teal-700' },
  { label: 'Indigo → Purple', value: 'from-indigo-600 to-purple-700' },
  { label: 'Rose → Orange', value: 'from-rose-600 to-orange-500' },
  { label: 'Amber → Red', value: 'from-amber-500 to-red-600' },
  { label: 'Slate Dark', value: 'from-slate-800 to-slate-950' },
]

const ICON_OPTIONS: { value: string; label: string }[] = [
  { value: 'gift', label: 'Gift' },
  { value: 'truck', label: 'Truck' },
  { value: 'zap', label: 'Zap' },
  { value: 'flame', label: 'Flame' },
  { value: 'sparkles', label: 'Sparkles' },
]

function renderBannerIcon(iconName?: string) {
  switch (iconName?.toLowerCase()) {
    case 'truck':
      return <Truck className="h-5 w-5 text-sky-200" />
    case 'zap':
      return <Zap className="h-5 w-5 text-sky-200" />
    case 'flame':
      return <Flame className="h-5 w-5 text-amber-200" />
    case 'sparkles':
      return <Sparkles className="h-5 w-5 text-sky-200" />
    case 'gift':
    default:
      return <Gift className="h-5 w-5 text-sky-200" />
  }
}

const EMPTY_BANNER: Omit<HeroSideBanner, 'id'> = {
  tag: 'Special Offer',
  title: '',
  subtitle: '',
  buttonText: 'Shop Now →',
  linkType: 'search',
  linkValue: 'deals',
  gradient: 'from-sky-600 to-cyan-600',
  icon: 'gift',
  active: true,
}

export function HeroSideBannersPanel() {
  const siteConfig = useStore((s) => s.siteConfig)
  const fetchSiteConfig = useStore((s) => s.fetchSiteConfig)

  const [categories, setCategories] = useState<{ id: string; name: string }[]>([])
  const [banners, setBanners] = useState<HeroSideBanner[]>(
    Array.isArray(siteConfig?.heroSideBanners)
      ? siteConfig.heroSideBanners
      : DEFAULT_HERO_SIDE_BANNERS
  )
  const [saving, setSaving] = useState(false)
  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [form, setForm] = useState<Omit<HeroSideBanner, 'id'>>(EMPTY_BANNER)

  useEffect(() => {
    fetch('/api/categories?flat=true')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.categories)) {
          setCategories(data.categories)
        }
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (Array.isArray(siteConfig?.heroSideBanners)) {
      setBanners(siteConfig.heroSideBanners)
    }
  }, [siteConfig?.heroSideBanners])

  const persistBanners = async (updated: HeroSideBanner[], successMsg: string) => {
    setSaving(true)
    try {
      const res = await fetch('/api/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: 'hero_side_banners',
          value: updated,
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Failed to save side banners')
      }
      setBanners(updated)
      await fetchSiteConfig(true)
      toast.success(successMsg)
      return true
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to save side banners')
      return false
    } finally {
      setSaving(false)
    }
  }

  const handleOpenCreate = () => {
    setEditingIndex(null)
    setIsCreating(true)
    setForm({ ...EMPTY_BANNER })
  }

  const handleOpenEdit = (idx: number) => {
    const b = banners[idx]
    if (!b) return
    setIsCreating(false)
    setEditingIndex(idx)
    setForm({
      tag: b.tag || '',
      title: b.title || '',
      subtitle: b.subtitle || '',
      buttonText: b.buttonText || '',
      linkType: b.linkType || 'search',
      linkValue: b.linkValue || '',
      gradient: b.gradient || 'from-sky-600 to-cyan-600',
      icon: b.icon || 'gift',
      active: b.active !== false,
    })
  }

  const handleCancelForm = () => {
    setEditingIndex(null)
    setIsCreating(false)
  }

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.title.trim()) {
      toast.error('Title is required')
      return
    }

    const nextBanner: HeroSideBanner = {
      id:
        editingIndex !== null && banners[editingIndex]
          ? banners[editingIndex].id
          : `side-${Date.now()}`,
      tag: form.tag.trim(),
      title: form.title.trim(),
      subtitle: form.subtitle.trim(),
      buttonText: form.buttonText.trim() || 'Claim Voucher →',
      linkType: form.linkType,
      linkValue: form.linkType === 'flash-sale' ? '' : form.linkValue.trim(),
      gradient: form.gradient.trim() || 'from-sky-600 to-cyan-600',
      icon: form.icon || 'gift',
      active: form.active !== false,
    }

    const updated =
      editingIndex !== null
        ? banners.map((b, i) => (i === editingIndex ? nextBanner : b))
        : [...banners, nextBanner]

    const ok = await persistBanners(
      updated,
      editingIndex !== null ? 'Side banner updated' : 'Side banner added'
    )
    if (ok) {
      handleCancelForm()
    }
  }

  const handleToggleActive = async (idx: number) => {
    const updated = banners.map((b, i) =>
      i === idx ? { ...b, active: b.active === false } : b
    )
    await persistBanners(
      updated,
      updated[idx].active ? 'Side banner activated' : 'Side banner hidden'
    )
  }

  const handleMove = async (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir
    if (targetIdx < 0 || targetIdx >= banners.length) return
    const updated = [...banners]
    const [moved] = updated.splice(idx, 1)
    updated.splice(targetIdx, 0, moved)
    await persistBanners(updated, 'Side banner order updated')
  }

  const handleDelete = async (idx: number) => {
    const updated = banners.filter((_, i) => i !== idx)
    await persistBanners(updated, 'Side banner removed')
    if (editingIndex === idx) {
      handleCancelForm()
    }
  }

  const handleResetDefaults = async () => {
    setSaving(true)
    try {
      const res = await fetch('/api/config?key=hero_side_banners', {
        method: 'DELETE',
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Failed to reset side banners')
      }
      setBanners(DEFAULT_HERO_SIDE_BANNERS)
      handleCancelForm()
      await fetchSiteConfig(true)
      toast.success('Hero side banners reset to defaults')
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to reset side banners')
    } finally {
      setSaving(false)
    }
  }

  const activeBanners = banners.filter((b) => b.active !== false)
  const previewBanners = activeBanners.slice(0, 2)
  const showForm = isCreating || editingIndex !== null

  return (
    <Card className="p-5 bg-white border border-gray-200 shadow-xs space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-gray-100">
        <div>
          <h2 className="font-bold text-base text-gray-900 flex items-center gap-2">
            <Gift className="h-5 w-5 text-sky-600" /> Hero Side Banners (Right Column)
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Control the two promotional cards shown beside the homepage hero carousel. The first 2 active cards are displayed.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleResetDefaults}
            disabled={saving}
            className="text-xs h-8 text-gray-600 hover:text-sky-600"
          >
            <RotateCcw className="h-3.5 w-3.5 mr-1" /> Reset Defaults
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleOpenCreate}
            disabled={saving}
            className="bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs h-8"
          >
            <Plus className="h-3.5 w-3.5 mr-1" /> Add Side Banner
          </Button>
        </div>
      </div>

      {/* Live Preview */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
            Homepage Live Preview ({previewBanners.length}/2 active shown)
          </span>
          {activeBanners.length === 0 && (
            <span className="text-xs text-amber-600 font-medium">
              All banners hidden — hero slider will expand to full width
            </span>
          )}
        </div>
        {previewBanners.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl">
            {previewBanners.map((banner, idx) => (
              <div
                key={banner.id || idx}
                className={`bg-gradient-to-br ${banner.gradient || (idx === 0 ? 'from-sky-600 to-cyan-600' : 'from-sky-800 to-sky-950')} text-white rounded-xl p-5 flex flex-col justify-between gap-3 shadow-xs`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-white/20 backdrop-blur px-2 py-0.5 rounded-full">
                    {banner.tag || 'Special Offer'}
                  </span>
                  {renderBannerIcon(banner.icon)}
                </div>
                <div>
                  <h3 className="text-xl font-black leading-tight">{banner.title}</h3>
                  <p className="text-xs text-sky-100 mt-1">{banner.subtitle}</p>
                </div>
                <span className="text-xs font-bold text-sky-900 bg-white px-3 py-1.5 rounded-md self-start shadow-2xs">
                  {banner.buttonText || 'Claim Voucher →'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create / Edit Form */}
      {showForm && (
        <form
          onSubmit={handleSubmitForm}
          className="rounded-xl border border-sky-200 bg-sky-50/40 p-4 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-gray-900">
              {editingIndex !== null ? 'Edit Side Banner' : 'New Side Banner'}
            </h3>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleCancelForm}
              className="h-7 w-7 text-gray-500"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Badge Tag</Label>
              <Input
                value={form.tag}
                onChange={(e) => setForm({ ...form, tag: e.target.value })}
                placeholder="e.g. New User Bonus"
                className="bg-white h-9 text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Title *</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. ৳200 OFF"
                required
                className="bg-white h-9 text-sm"
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs font-semibold">Subtitle</Label>
              <Input
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                placeholder="e.g. On your first marketplace purchase"
                className="bg-white h-9 text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Button Text</Label>
              <Input
                value={form.buttonText}
                onChange={(e) => setForm({ ...form, buttonText: e.target.value })}
                placeholder="e.g. Claim Voucher →"
                className="bg-white h-9 text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Icon</Label>
              <select
                value={form.icon || 'gift'}
                onChange={(e) => setForm({ ...form, icon: e.target.value })}
                className="w-full h-9 rounded-md border border-input bg-white px-3 text-sm"
              >
                {ICON_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Click Action</Label>
              <select
                value={form.linkType}
                onChange={(e) =>
                  setForm({
                    ...form,
                    linkType: e.target.value as HeroSideBanner['linkType'],
                  })
                }
                className="w-full h-9 rounded-md border border-input bg-white px-3 text-sm"
              >
                <option value="search">Search Query</option>
                <option value="category">Category Page</option>
                <option value="flash-sale">Flash Sale Page</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">
                {form.linkType === 'category'
                  ? 'Category'
                  : form.linkType === 'flash-sale'
                    ? 'Target (Flash Sale)'
                    : 'Search Keyword'}
              </Label>
              {form.linkType === 'category' && categories.length > 0 ? (
                <select
                  value={form.linkValue}
                  onChange={(e) => setForm({ ...form, linkValue: e.target.value })}
                  className="w-full h-9 rounded-md border border-input bg-white px-3 text-sm"
                >
                  <option value="">Select a category...</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              ) : (
                <Input
                  value={form.linkType === 'flash-sale' ? 'flash-sale' : form.linkValue}
                  onChange={(e) => setForm({ ...form, linkValue: e.target.value })}
                  disabled={form.linkType === 'flash-sale'}
                  placeholder={form.linkType === 'category' ? 'Category ID' : 'e.g. featured or deals'}
                  className="bg-white h-9 text-sm"
                />
              )}
            </div>
          </div>

          {/* Gradient Presets */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold">Background Gradient</Label>
            <div className="flex flex-wrap gap-2">
              {GRADIENT_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => setForm({ ...form, gradient: preset.value })}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium transition cursor-pointer ${
                    form.gradient === preset.value
                      ? 'border-sky-600 bg-white ring-2 ring-sky-200 text-sky-900'
                      : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <span
                    className={`h-3.5 w-3.5 rounded-full bg-gradient-to-br ${preset.value}`}
                  />
                  {preset.label}
                </button>
              ))}
            </div>
            <Input
              value={form.gradient}
              onChange={(e) => setForm({ ...form, gradient: e.target.value })}
              placeholder="Tailwind gradient classes, e.g. from-sky-600 to-cyan-600"
              className="bg-white h-8 text-xs font-mono"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <label className="flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.active !== false}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
                className="rounded border-gray-300 text-sky-600 focus:ring-sky-500"
              />
              Active (visible on homepage)
            </label>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCancelForm}
                disabled={saving}
                className="h-8 text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={saving}
                className="h-8 text-xs bg-sky-600 hover:bg-sky-700 text-white font-bold"
              >
                {saving ? 'Saving...' : editingIndex !== null ? 'Save Changes' : 'Add Banner'}
              </Button>
            </div>
          </div>
        </form>
      )}

      {/* Banner List */}
      <div className="space-y-3">
        {banners.length === 0 ? (
          <div className="text-center py-8 border border-dashed border-gray-200 rounded-xl text-xs text-gray-500">
            No side banners configured. Click <strong>Add Side Banner</strong> or{' '}
            <strong>Reset Defaults</strong> to restore the default cards.
          </div>
        ) : (
          banners.map((banner, idx) => {
            const activeSlot =
              banner.active !== false
                ? activeBanners.findIndex((b) => b.id === banner.id)
                : -1
            return (
              <div
                key={banner.id || idx}
                className={`rounded-xl border p-4 transition-all ${
                  banner.active === false
                    ? 'bg-gray-50/70 border-gray-200 opacity-60'
                    : 'bg-white border-gray-200 hover:border-sky-300 shadow-2xs'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      className={`h-12 w-12 rounded-lg bg-gradient-to-br ${banner.gradient || 'from-sky-600 to-cyan-600'} flex items-center justify-center shrink-0`}
                    >
                      {renderBannerIcon(banner.icon)}
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-sky-100 text-sky-800">
                          {banner.tag || 'Special Offer'}
                        </span>
                        {activeSlot === 0 && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                            Slot 1 (Top)
                          </span>
                        )}
                        {activeSlot === 1 && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                            Slot 2 (Bottom)
                          </span>
                        )}
                        {activeSlot > 1 && (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                            Standby (only first 2 active show)
                          </span>
                        )}
                        {banner.active === false && (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-gray-200 text-gray-600">
                            Hidden
                          </span>
                        )}
                      </div>
                      <div className="font-bold text-sm text-gray-900">{banner.title}</div>
                      <div className="text-xs text-gray-500">
                        {banner.subtitle} • Button: <strong>{banner.buttonText}</strong> • Link:{' '}
                        <code className="text-[11px] bg-gray-100 px-1 rounded">
                          {banner.linkType}
                          {banner.linkType !== 'flash-sale' && banner.linkValue
                            ? `:${banner.linkValue}`
                            : ''}
                        </code>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={() => handleMove(idx, -1)}
                      disabled={idx === 0 || saving}
                      title="Move up"
                      className="h-8 w-8"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={() => handleMove(idx, 1)}
                      disabled={idx === banners.length - 1 || saving}
                      title="Move down"
                      className="h-8 w-8"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={() => handleToggleActive(idx)}
                      disabled={saving}
                      title={banner.active === false ? 'Activate' : 'Hide'}
                      className={`h-8 w-8 ${banner.active === false ? 'text-gray-400' : 'text-emerald-600'}`}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={() => handleOpenEdit(idx)}
                      disabled={saving}
                      title="Edit side banner"
                      className="h-8 w-8 text-sky-600 hover:bg-sky-50"
                    >
                      <Edit className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={() => handleDelete(idx)}
                      disabled={saving}
                      title="Delete side banner"
                      className="h-8 w-8 text-red-500 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>
    </Card>
  )
}
