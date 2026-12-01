'use client'

import React, { useRef, useState } from 'react'
import {
  Bold,
  Italic,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Image as ImageIcon,
  Upload,
  Sparkles,
  Quote,
  Minus,
  Eye,
  Columns,
  Edit3,
  RotateCcw,
  Check,
  AlertCircle,
  HelpCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { RichDescriptionRenderer } from '@/components/common/rich-description-renderer'

interface RichDescriptionEditorProps {
  value: string
  onChange: (value: string) => void
  productName?: string
  placeholder?: string
  className?: string
}

export function RichDescriptionEditor({
  value,
  onChange,
  productName = 'Product',
  placeholder = 'Enter comprehensive product description, features, specifications, and insert promotional infographic banners...',
  className = '',
}: RichDescriptionEditorProps) {
  const [viewMode, setViewMode] = useState<'write' | 'split' | 'preview'>('write')
  const [showImageUrlModal, setShowImageUrlModal] = useState(false)
  const [imageUrl, setImageUrl] = useState('')
  const [imageAlt, setImageAlt] = useState('')
  const [isUploading, setIsUploading] = useState(false)

  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const bannerFileInputRef = useRef<HTMLInputElement>(null)

  // Insert or wrap text at current cursor location
  const insertAtCursor = (prefix: string, suffix: string = '', defaultText: string = '') => {
    const textarea = textareaRef.current
    if (!textarea) {
      onChange(value + (value.endsWith('\n') ? '' : '\n') + prefix + defaultText + suffix)
      return
    }

    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const selectedText = value.substring(start, end)
    const textToInsert = selectedText || defaultText
    const newText =
      value.substring(0, start) +
      prefix +
      textToInsert +
      suffix +
      value.substring(end)

    onChange(newText)

    // Restore cursor position inside or right after inserted block
    setTimeout(() => {
      textarea.focus()
      const newCursorPos = start + prefix.length + textToInsert.length + suffix.length
      textarea.setSelectionRange(newCursorPos, newCursorPos)
    }, 10)
  }

  // Formatting actions
  const handleBold = () => insertAtCursor('**', '**', 'bold text')
  const handleItalic = () => insertAtCursor('*', '*', 'italic text')
  const handleH2 = () => insertAtCursor('\n## ', '\n', 'Section Heading')
  const handleH3 = () => insertAtCursor('\n### ', '\n', 'Subheading')
  const handleBullet = () => insertAtCursor('\n• ', '', 'Key feature point')
  const handleNumbered = () => insertAtCursor('\n1. ', '', 'Step or item')
  const handleQuote = () => insertAtCursor('\n> ', '', 'Special notice or highlight')
  const handleDivider = () => insertAtCursor('\n---\n', '', '')

  // Insert Image URL
  const handleConfirmImageUrl = () => {
    if (!imageUrl.trim()) {
      toast.error('Please enter an image URL')
      return
    }
    const alt = imageAlt.trim() || 'Product Promotional Banner'
    insertAtCursor(`\n![${alt}](`, ')\n', imageUrl.trim())
    setImageUrl('')
    setImageAlt('')
    setShowImageUrlModal(false)
    toast.success('Infographic image inserted into description')
  }

  // Handle direct file upload for infographic banner
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    const file = files[0]
    setIsUploading(true)

    try {
      const formData = new FormData()
      formData.append('files', file)

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      })

      if (res.ok) {
        const data = await res.json()
        if (data.urls && data.urls.length > 0) {
          const uploadedUrl = data.urls[0]
          insertAtCursor(`\n![${file.name.replace(/\.[^/.]+$/, '')} Infographic](`, ')\n', uploadedUrl)
          toast.success('Infographic poster uploaded and embedded')
          setIsUploading(false)
          return
        }
      }

      // Fallback: Read as base64 data URL
      const reader = new FileReader()
      reader.onload = () => {
        const dataUrl = reader.result as string
        insertAtCursor(`\n![Product Infographic](`, ')\n', dataUrl)
        toast.success('Image banner added to description')
        setIsUploading(false)
      }
      reader.readAsDataURL(file)
    } catch {
      toast.error('Failed to upload image')
      setIsUploading(false)
    } finally {
      if (bannerFileInputRef.current) bannerFileInputRef.current.value = ''
    }
  }

  // One-Click Rich Media Standard Template
  const handleInsertStandardTemplate = () => {
    const template = `### Features:
• Detachable cover net, easy to wipe and keep clean
• Simple touch operation with multi-level adjustments
• Low noise, high-efficiency long-life brushless motor
• Compact, foldable, and lightweight portable design

### Specifications:
• Material: High-grade durable ABS
• Power / Battery: 1200mAh rechargeable lithium battery
• Charging Interface: USB Type-C fast charging
• Speed Modes: 3 adjustable wind speed settings
• Button Mode: Intelligent touch control

![Product Infographic Banner](https://images.unsplash.com/photo-1585771724684-38269d6639fd?auto=format&fit=crop&w=1200&q=80)
`
    if (value.trim()) {
      if (confirm('Append standard description template to your existing content?')) {
        onChange(value + (value.endsWith('\n') ? '\n' : '\n\n') + template)
        toast.success('Rich template appended')
      }
    } else {
      onChange(template)
      toast.success('Rich description template loaded')
    }
  }

  // Clear text
  const handleClear = () => {
    if (value.trim() && confirm('Are you sure you want to clear the description?')) {
      onChange('')
    }
  }

  // Word and character count
  const wordCount = value.trim() ? value.trim().split(/\s+/).length : 0
  const charCount = value.length

  return (
    <div className={`rich-description-editor border border-slate-200 rounded-xl bg-white overflow-hidden shadow-xs ${className}`}>
      {/* Header bar with Mode Switcher */}
      <div className="bg-slate-50/80 px-3 py-2 border-b border-slate-200 flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#0284C7]" />
            Detailed Rich Description
          </span>
          <span className="text-[10px] font-semibold bg-sky-50 text-[#0284C7] border border-sky-100 px-1.5 py-0.5 rounded">
            Markdown & Rich Media
          </span>
        </div>

        {/* View Mode Buttons */}
        <div className="flex items-center bg-slate-200/70 p-0.5 rounded-lg text-xs">
          <button
            type="button"
            onClick={() => setViewMode('write')}
            className={`px-2.5 py-1 rounded-md font-semibold flex items-center gap-1 transition ${
              viewMode === 'write'
                ? 'bg-white text-[#0284C7] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="Edit description markdown"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Write
          </button>
          <button
            type="button"
            onClick={() => setViewMode('split')}
            className={`px-2.5 py-1 rounded-md font-semibold flex items-center gap-1 transition hidden sm:flex ${
              viewMode === 'split'
                ? 'bg-white text-[#0284C7] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="Side-by-side editing and live preview"
          >
            <Columns className="h-3.5 w-3.5" />
            Split View
          </button>
          <button
            type="button"
            onClick={() => setViewMode('preview')}
            className={`px-2.5 py-1 rounded-md font-semibold flex items-center gap-1 transition ${
              viewMode === 'preview'
                ? 'bg-white text-[#0284C7] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="Preview customer product page view"
          >
            <Eye className="h-3.5 w-3.5" />
            Preview
          </button>
        </div>
      </div>

      {/* Formatting Toolbar */}
      {viewMode !== 'preview' && (
        <div className="bg-white px-3 py-1.5 border-b border-slate-200 flex items-center gap-1 flex-wrap text-slate-700">
          <button
            type="button"
            onClick={handleBold}
            title="Bold (**text**)"
            className="p-1.5 hover:bg-slate-100 rounded-md transition text-slate-700"
          >
            <Bold className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleItalic}
            title="Italic (*text*)"
            className="p-1.5 hover:bg-slate-100 rounded-md transition text-slate-700"
          >
            <Italic className="h-3.5 w-3.5" />
          </button>

          <span className="h-4 w-px bg-slate-200 mx-0.5" />

          <button
            type="button"
            onClick={handleH2}
            title="Heading 2 (## Section)"
            className="p-1.5 hover:bg-slate-100 rounded-md transition text-slate-700 font-bold text-xs"
          >
            <Heading2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleH3}
            title="Heading 3 (### Subheading)"
            className="p-1.5 hover:bg-slate-100 rounded-md transition text-slate-700 font-bold text-xs"
          >
            <Heading3 className="h-3.5 w-3.5" />
          </button>

          <span className="h-4 w-px bg-slate-200 mx-0.5" />

          <button
            type="button"
            onClick={handleBullet}
            title="Bullet Point (• )"
            className="p-1.5 hover:bg-slate-100 rounded-md transition text-slate-700"
          >
            <List className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleNumbered}
            title="Numbered List (1. )"
            className="p-1.5 hover:bg-slate-100 rounded-md transition text-slate-700"
          >
            <ListOrdered className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleQuote}
            title="Blockquote (> )"
            className="p-1.5 hover:bg-slate-100 rounded-md transition text-slate-700"
          >
            <Quote className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleDivider}
            title="Divider Line (---)"
            className="p-1.5 hover:bg-slate-100 rounded-md transition text-slate-700"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>

          <span className="h-4 w-px bg-slate-200 mx-0.5" />

          {/* Image & Media Actions */}
          <button
            type="button"
            onClick={() => setShowImageUrlModal(true)}
            title="Insert Banner Image by URL"
            className="px-2 py-1 hover:bg-sky-50 text-[#0284C7] rounded-md transition text-xs font-semibold flex items-center gap-1"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            Image URL
          </button>

          <input
            type="file"
            ref={bannerFileInputRef}
            onChange={handleFileUpload}
            accept="image/*"
            className="hidden"
          />
          <button
            type="button"
            onClick={() => bannerFileInputRef.current?.click()}
            disabled={isUploading}
            title="Upload Infographic Poster Image from Computer"
            className="px-2 py-1 hover:bg-sky-50 text-[#0284C7] rounded-md transition text-xs font-semibold flex items-center gap-1"
          >
            <Upload className="h-3.5 w-3.5" />
            {isUploading ? 'Uploading...' : 'Upload Banner'}
          </button>

          {/* Quick Rich Template */}
          <button
            type="button"
            onClick={handleInsertStandardTemplate}
            title="Insert 1-Click Standard Rich Media Template (Features + Specs + Banner)"
            className="ml-auto px-2.5 py-1 bg-gradient-to-r from-sky-500 to-sky-600 hover:from-sky-600 hover:to-sky-700 text-white rounded-md text-xs font-semibold flex items-center gap-1 shadow-xs transition"
          >
            <Sparkles className="h-3 w-3" />
            Rich Template
          </button>
        </div>
      )}

      {/* URL Insertion Modal / Expandable Card */}
      {showImageUrlModal && (
        <div className="bg-sky-50/70 p-3 border-b border-sky-100 flex flex-col sm:flex-row items-center gap-2 text-xs animate-in slide-in-from-top-2">
          <Input
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="Image URL (e.g. https://.../infographic.jpg)"
            className="h-8 text-xs bg-white border-sky-200 flex-1"
          />
          <Input
            value={imageAlt}
            onChange={(e) => setImageAlt(e.target.value)}
            placeholder="Alt text / Caption (optional)"
            className="h-8 text-xs bg-white border-sky-200 w-full sm:w-48"
          />
          <div className="flex items-center gap-1 w-full sm:w-auto justify-end">
            <Button
              type="button"
              size="sm"
              onClick={handleConfirmImageUrl}
              className="h-8 px-3 bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-semibold"
            >
              <Check className="h-3 w-3 mr-1" /> Insert
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowImageUrlModal(false)}
              className="h-8 px-2 text-slate-500 hover:bg-slate-100 text-xs"
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Editor Body */}
      <div className="p-3">
        {viewMode === 'write' && (
          <Textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            rows={10}
            className="text-xs sm:text-sm bg-white border-slate-200 focus-visible:ring-[#0284C7] font-mono leading-relaxed resize-y min-h-[220px]"
          />
        )}

        {viewMode === 'split' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center justify-between">
                <span>Markdown Input</span>
                <span className="text-slate-400 font-normal">Supports **bold**, • bullets, ![banner](url)</span>
              </div>
              <Textarea
                ref={textareaRef}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                rows={12}
                className="text-xs bg-white border-slate-200 focus-visible:ring-[#0284C7] font-mono leading-relaxed resize-y min-h-[260px]"
              />
            </div>
            <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/50 overflow-y-auto max-h-[360px]">
              <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5 border-b pb-1">
                <Eye className="h-3 w-3 text-[#0284C7]" />
                <span>Live Customer Preview</span>
              </div>
              <RichDescriptionRenderer content={value} productName={productName} />
            </div>
          </div>
        )}

        {viewMode === 'preview' && (
          <div className="p-4 bg-white border border-slate-100 rounded-xl min-h-[200px]">
            <div className="flex items-center gap-2 mb-3 pb-2 border-b border-slate-100">
              <h4 className="text-sm font-bold text-slate-900">
                Product details of {productName || 'Your Product'}
              </h4>
            </div>
            <RichDescriptionRenderer content={value} productName={productName} />
          </div>
        )}
      </div>

      {/* Footer Status Bar with Rich Description Tips & Statistics */}
      <div className="bg-slate-50 px-3 py-2 border-t border-slate-200 flex items-center justify-between flex-wrap gap-2 text-[11px] text-slate-500">
        <div className="flex items-center gap-3">
          <span>Words: <strong className="text-slate-700">{wordCount}</strong></span>
          <span>Characters: <strong className="text-slate-700">{charCount}</strong></span>
          <span className="hidden sm:inline text-slate-300">|</span>
          <span className="hidden sm:inline text-slate-500 flex items-center gap-1">
            <HelpCircle className="h-3 w-3 text-sky-500 inline" />
            Rich Media Description: Embed infographic banners & bullets
          </span>
        </div>

        <div className="flex items-center gap-2">
          {value.trim() && (
            <button
              type="button"
              onClick={handleClear}
              className="text-slate-400 hover:text-red-600 transition flex items-center gap-1 text-[11px]"
            >
              <RotateCcw className="h-3 w-3" /> Clear
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

