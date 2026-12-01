'use client'

import React, { useState, useEffect } from 'react'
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Layers,
  Sparkles,
  Info,
  CheckCircle2,
  FolderTree,
  Eye,
  Tag,
  ArrowRight,
  Palette,
  Image as ImageIcon,
} from 'lucide-react'

// FieldInfo helper component matching ProductFormView
function FieldInfo({ text }: { text: string }) {
  return (
    <span
      className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-sky-50 text-[#0284C7] hover:bg-sky-100 cursor-pointer ml-1.5 transition text-[10px] font-bold"
      title={text}
    >
      i
    </span>
  )
}

const CATEGORY_ICON_PRESETS = [
  { key: 'smartphone', emoji: '📱', label: 'Phones' },
  { key: 'laptop', emoji: '💻', label: 'Electronics' },
  { key: 'shirt', emoji: '👕', label: 'Fashion' },
  { key: 'shopping-cart', emoji: '🛒', label: 'Groceries' },
  { key: 'heart', emoji: '💄', label: 'Beauty' },
  { key: 'sofa', emoji: '🛋️', label: 'Home Living' },
  { key: 'dumbbell', emoji: '🏋️', label: 'Sports' },
  { key: 'book', emoji: '📚', label: 'Books' },
  { key: 'watch', emoji: '⌚', label: 'Smartwatches' },
  { key: 'headphones', emoji: '🎧', label: 'Audio' },
  { key: 'tv', emoji: '📺', label: 'TV & Video' },
  { key: 'camera', emoji: '📷', label: 'Cameras' },
  { key: 'baby', emoji: '🍼', label: 'Baby & Kids' },
  { key: 'car', emoji: '🚗', label: 'Automotive' },
  { key: 'tool', emoji: '🔧', label: 'Tools' },
]

export interface CategoryFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editingCategory: any | null
  categories: any[]
  onSave: (payload: { id?: string; name: string; parentId: string | null; icon: string | null }) => Promise<void>
}

export function CategoryFormModal({
  open,
  onOpenChange,
  editingCategory,
  categories,
  onSave,
}: CategoryFormModalProps) {
  const [name, setName] = useState('')
  const [parentId, setParentId] = useState('none')
  const [icon, setIcon] = useState('shopping-cart')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (editingCategory) {
      setName(editingCategory.name || '')
      setParentId(editingCategory.parentId || 'none')
      setIcon(editingCategory.icon || 'shopping-cart')
    } else {
      setName('')
      setParentId('none')
      setIcon('shopping-cart')
    }
  }, [editingCategory, open])

  const slugPreview = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

  const currentEmoji = CATEGORY_ICON_PRESETS.find((p) => p.key === icon)?.emoji || icon || '🛍️'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return

    setSaving(true)
    try {
      await onSave({
        id: editingCategory?.id,
        name: name.trim(),
        parentId: parentId === 'none' ? null : parentId,
        icon: icon.trim() || null,
      })
      onOpenChange(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl bg-[#F8FAFC] p-0 overflow-hidden rounded-2xl border border-slate-200">
        <form onSubmit={handleSubmit} className="flex flex-col max-h-[90vh]">
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-[#0369A1] to-[#0284C7] p-5 text-white">
            <DialogHeader>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-white/20 backdrop-blur-xs flex items-center justify-center text-white">
                  <Layers className="h-4 w-4" />
                </div>
                <DialogTitle className="text-base sm:text-lg font-bold text-white">
                  {editingCategory ? 'Edit Product Category' : 'Create New Category'}
                </DialogTitle>
              </div>
              <DialogDescription className="text-xs text-sky-100 mt-1">
                Configure category hierarchy, visual icon presets, and public catalog presentation.
              </DialogDescription>
            </DialogHeader>
          </div>

          {/* Form Body with Section Cards */}
          <div className="p-5 space-y-4 overflow-y-auto">
            {/* Card 1: Basic Information */}
            <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-2xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#0284C7]" />
                  Category Details &amp; Hierarchy
                </span>
                <span className="text-[10px] bg-sky-50 text-[#0284C7] font-semibold px-2 py-0.5 rounded">
                  Required *
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <div className="flex items-center">
                    <Label className="text-xs font-bold text-slate-800">Category Name *</Label>
                    <FieldInfo text="Customer-facing category name displayed on the header menu and filters." />
                  </div>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Smart Watches, Groceries"
                    className="h-9 text-xs bg-white border-slate-200 rounded-xl focus-visible:ring-[#0284C7]"
                    required
                    autoFocus
                  />
                  {name.trim() && (
                    <div className="text-[10px] text-slate-400 font-mono">
                      URL: /category/<span className="text-[#0284C7] font-bold">{slugPreview || 'category'}</span>
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <div className="flex items-center">
                    <Label className="text-xs font-bold text-slate-800">Parent Classification</Label>
                    <FieldInfo text="Select Top-Level for main menu bars, or choose a parent category to create a subcategory." />
                  </div>
                  <Select value={parentId} onValueChange={setParentId}>
                    <SelectTrigger className="h-9 text-xs bg-white border-sky-200 rounded-xl focus:ring-[#0284C7]">
                      <SelectValue placeholder="Top-Level Category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">
                        📂 Top-Level Category (Main Header &amp; Home)
                      </SelectItem>
                      {categories
                        .filter((c) => !editingCategory || c.id !== editingCategory.id)
                        .map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.icon ? (CATEGORY_ICON_PRESETS.find((p) => p.key === c.icon)?.emoji || c.icon) : '🛍️'} {c.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Card 2: Visual Icon & Branding */}
            <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-2xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Palette className="h-3.5 w-3.5 text-[#0284C7]" />
                  Visual Icon &amp; Badge Picker
                </span>
                <span className="text-[10px] text-slate-400">Selected: {currentEmoji}</span>
              </div>

              {/* Preset Icon Grid */}
              <div className="grid grid-cols-5 gap-2 p-2 bg-slate-50/80 rounded-xl border border-slate-100">
                {CATEGORY_ICON_PRESETS.map((p) => {
                  const isSelected = icon === p.key || icon === p.emoji
                  return (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => setIcon(p.key)}
                      className={`flex flex-col items-center justify-center p-2 rounded-xl border text-center transition ${
                        isSelected
                          ? 'border-[#0284C7] bg-sky-50 text-[#0284C7] shadow-xs'
                          : 'border-transparent bg-white hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      <span className="text-xl">{p.emoji}</span>
                      <span className="text-[10px] font-semibold mt-1 truncate max-w-full">
                        {p.label}
                      </span>
                    </button>
                  )
                })}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <Input
                  value={icon}
                  onChange={(e) => setIcon(e.target.value)}
                  placeholder="Or enter any custom emoji (e.g. 🎒, 🎮, 🥩)"
                  className="h-8 text-xs bg-white border-slate-200 rounded-xl"
                />
              </div>
            </div>

            {/* Card 3: Live Customer Preview */}
            <div className="bg-gradient-to-r from-sky-50 to-cyan-50 rounded-xl p-4 border border-sky-100 space-y-2">
              <div className="text-[11px] font-bold text-sky-900 uppercase tracking-wider flex items-center gap-1.5">
                <Eye className="h-3.5 w-3.5 text-[#0284C7]" />
                Customer UI Live Preview
              </div>

              <div className="flex items-center gap-4 bg-white p-3 rounded-xl border border-sky-100 shadow-2xs">
                {/* Tile Preview */}
                <div className="flex flex-col items-center justify-center p-2 rounded-xl bg-slate-50 border border-slate-200 w-20 h-20 shrink-0 text-center">
                  <span className="text-2xl">{currentEmoji}</span>
                  <span className="text-[10px] font-bold text-slate-800 truncate max-w-full mt-1">
                    {name.trim() || 'Category'}
                  </span>
                </div>

                <div className="text-xs space-y-1 text-slate-600">
                  <div>
                    <strong className="text-slate-800">Placement: </strong>
                    {parentId === 'none' ? 'Primary Navigation Bar & Home Grid' : 'Subcategory Menu Item'}
                  </div>
                  <div>
                    <strong className="text-slate-800">Slug: </strong>
                    <code className="text-[11px] font-mono bg-slate-100 px-1 py-0.5 rounded">
                      /category/{slugPreview || 'untitled'}
                    </code>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Will be instantly available in the Category Drawer &amp; Search filters.
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <DialogFooter className="bg-white p-4 border-t border-slate-200 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="text-xs h-9 px-4 rounded-xl border-slate-200"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving || !name.trim()}
              className="text-xs h-9 px-5 bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold rounded-xl shadow-xs"
            >
              {saving ? 'Saving Category...' : editingCategory ? 'Update Category' : 'Save Category'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

