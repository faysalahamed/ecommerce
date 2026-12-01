'use client'

import React, { useState, useEffect, useRef } from 'react'
import {
  Image as ImageIcon,
  Upload,
  Search,
  Trash2,
  Copy,
  Check,
  CheckCircle2,
  HardDrive,
  RefreshCw,
  Loader2,
  Plus,
  Eye,
  FileText,
  X,
  Layers,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import { copyToClipboard } from '@/lib/clipboard'

export interface MediaItem {
  id: string
  name: string
  url: string
  size?: number | null
  mimeType?: string | null
  folder?: string | null
  createdAt: string
}

function formatBytes(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}

export function MediaManagerPanel() {
  const [media, setMedia] = useState<MediaItem[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [previewItem, setPreviewItem] = useState<MediaItem | null>(null)
  const [totalStorageBytes, setTotalStorageBytes] = useState(0)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const fetchMedia = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/media?limit=100')
      const data = await res.json()
      if (data.ok && Array.isArray(data.media)) {
        setMedia(data.media)
        setTotalStorageBytes(data.totalStorageBytes || 0)
      }
    } catch {
      toast.error('Failed to load media files')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchMedia()
  }, [])

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    setUploading(true)
    const formData = new FormData()
    for (let i = 0; i < files.length; i++) {
      formData.append('files', files[i])
    }

    try {
      const res = await fetch('/api/media', {
        method: 'POST',
        body: formData,
      })
      const data = await res.json()
      if (res.ok && data.ok) {
        toast.success(`Successfully uploaded ${data.media.length} media file(s)!`)
        fetchMedia()
      } else {
        toast.error(data.error || 'Upload failed')
      }
    } catch {
      toast.error('Error uploading file')
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleDelete = async (item: MediaItem) => {
    if (!confirm(`Delete image "${item.name}"?`)) return

    try {
      const res = await fetch(`/api/media/${item.id}`, { method: 'DELETE' })
      const data = await res.json()
      if (res.ok) {
        toast.success('Media removed')
        setMedia((prev) => prev.filter((m) => m.id !== item.id))
        if (previewItem?.id === item.id) setPreviewItem(null)
      } else {
        toast.error(data.error || 'Failed to delete media')
      }
    } catch {
      toast.error('Error deleting media')
    }
  }

  const handleCopyUrl = async (url: string) => {
    const ok = await copyToClipboard(url)
    if (ok) toast.success('Image link copied to clipboard!')
    else toast.error('Failed to copy link')
  }

  const filteredMedia = media.filter((m) => {
    const q = searchQuery.toLowerCase().trim()
    if (!q) return true
    return m.name.toLowerCase().includes(q) || m.url.toLowerCase().includes(q)
  })

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-sky-950 to-indigo-950 rounded-2xl p-6 text-white shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-white/10 backdrop-blur-md">
                <ImageIcon className="h-6 w-6 text-sky-300" />
              </span>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Media Management Library</h1>
            </div>
            <p className="text-xs sm:text-sm text-sky-200 max-w-xl">
              Centralized repository for all product images, brand assets, and marketing banners with instant CDN linking.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start md:self-auto shrink-0">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              multiple
              accept="image/*"
              className="hidden"
            />
            <Button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="bg-sky-500 hover:bg-sky-600 text-white font-bold shadow-sm"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> Uploading...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-1.5" /> Upload Media
                </>
              )}
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={fetchMedia}
              title="Refresh"
              className="bg-white/10 hover:bg-white/20 border-white/20 text-white"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Storage & Stats Header */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4 rounded-xl border-gray-200 bg-white shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <ImageIcon className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Total Uploads</span>
              <p className="text-lg font-bold text-gray-900">{media.length} files</p>
            </div>
          </div>
        </Card>

        <Card className="p-4 rounded-xl border-gray-200 bg-white shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <HardDrive className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Storage Used</span>
              <p className="text-lg font-bold text-gray-900">{formatBytes(totalStorageBytes)}</p>
            </div>
          </div>
        </Card>

        <Card className="p-4 rounded-xl border-gray-200 bg-white shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Storage Status</span>
              <p className="text-lg font-bold text-emerald-700">Healthy &amp; Online</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex items-center justify-between gap-3">
        <div className="relative max-w-md w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search media by filename..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-10 bg-white border-gray-200 rounded-xl text-xs sm:text-sm"
          />
        </div>
        <span className="text-xs text-gray-500 font-medium">
          Showing <strong>{filteredMedia.length}</strong> of {media.length}
        </span>
      </div>

      {/* Media Grid */}
      {loading ? (
        <div className="py-24 flex flex-col items-center justify-center text-gray-400 gap-2">
          <Loader2 className="h-8 w-8 animate-spin text-sky-600" />
          <p className="text-xs">Loading media files...</p>
        </div>
      ) : filteredMedia.length === 0 ? (
        <Card className="py-16 text-center text-gray-400 space-y-2 rounded-2xl border-dashed">
          <ImageIcon className="h-10 w-10 mx-auto text-gray-300" />
          <p className="text-sm font-semibold text-gray-700">No media files found</p>
          <p className="text-xs text-gray-400">
            {searchQuery ? `No files match "${searchQuery}"` : 'Click "Upload Media" to add images to your library.'}
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
          {filteredMedia.map((item) => (
            <div
              key={item.id}
              className="group relative rounded-xl border border-gray-200 bg-white overflow-hidden shadow-2xs hover:shadow-md transition-all flex flex-col"
            >
              {/* Thumbnail Container */}
              <div
                onClick={() => setPreviewItem(item)}
                className="aspect-square bg-slate-50 cursor-pointer overflow-hidden flex items-center justify-center relative"
              >
                <img
                  src={item.url}
                  alt={item.name}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  onError={(e) => {
                    e.currentTarget.src = 'https://placehold.co/300x300?text=Preview'
                  }}
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={(e) => {
                      e.stopPropagation()
                      setPreviewItem(item)
                    }}
                    className="h-7 w-7 rounded-full bg-white/90 text-gray-800 hover:bg-white"
                  >
                    <Eye className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleCopyUrl(item.url)
                    }}
                    className="h-7 w-7 rounded-full bg-white/90 text-gray-800 hover:bg-white"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleDelete(item)
                    }}
                    className="h-7 w-7 rounded-full bg-rose-600 text-white hover:bg-rose-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              {/* File Info */}
              <div className="p-2.5 text-xs flex-1 flex flex-col justify-between border-t border-gray-100">
                <p className="font-semibold text-gray-800 truncate text-[11px]" title={item.name}>
                  {item.name}
                </p>
                <div className="flex items-center justify-between text-[10px] text-gray-400 mt-1">
                  <span>{formatBytes(item.size)}</span>
                  <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Preview Dialog */}
      <Dialog open={Boolean(previewItem)} onOpenChange={(open) => !open && setPreviewItem(null)}>
        {previewItem && (
          <DialogContent className="max-w-2xl rounded-2xl p-6">
            <DialogHeader>
              <DialogTitle className="text-sm font-bold text-gray-900 truncate flex items-center gap-2">
                <ImageIcon className="h-4 w-4 text-sky-600" />
                {previewItem.name}
              </DialogTitle>
              <DialogDescription className="text-xs text-gray-500">
                Uploaded on {new Date(previewItem.createdAt).toLocaleString()} • {formatBytes(previewItem.size)}
              </DialogDescription>
            </DialogHeader>

            <div className="aspect-video w-full rounded-xl bg-slate-900 overflow-hidden flex items-center justify-center my-2">
              <img
                src={previewItem.url}
                alt={previewItem.name}
                className="max-h-full max-w-full object-contain"
              />
            </div>

            <div className="space-y-1.5 text-xs bg-gray-50 p-3 rounded-xl border border-gray-200">
              <span className="font-semibold text-gray-700">Direct URL:</span>
              <div className="flex items-center gap-2">
                <Input readOnly value={previewItem.url} className="h-8 text-xs font-mono bg-white" />
                <Button
                  size="sm"
                  onClick={() => handleCopyUrl(previewItem.url)}
                  className="h-8 text-xs shrink-0 bg-sky-600 hover:bg-sky-700 text-white"
                >
                  <Copy className="h-3.5 w-3.5 mr-1" /> Copy Link
                </Button>
              </div>
            </div>

            <DialogFooter className="flex items-center justify-between sm:justify-between pt-2">
              <Button
                variant="destructive"
                size="sm"
                onClick={() => handleDelete(previewItem)}
                className="text-xs"
              >
                <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete Media
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPreviewItem(null)}
                className="text-xs"
              >
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </div>
  )
}

/**
 * Reusable Media Picker Dialog for Product Create & Edit Forms
 */
export interface MediaPickerModalProps {
  open: boolean
  onClose: () => void
  onAttach: (selectedUrls: string[]) => void
  multiple?: boolean
}

export function MediaPickerModal({ open, onClose, onAttach, multiple = true }: MediaPickerModalProps) {
  const [media, setMedia] = useState<MediaItem[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedUrls, setSelectedUrls] = useState<string[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)

  const fetchMedia = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/media?limit=100')
      const data = await res.json()
      if (data.ok && Array.isArray(data.media)) {
        setMedia(data.media)
      }
    } catch {
      toast.error('Failed to load media files')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open) {
      fetchMedia()
      setSelectedUrls([])
      setSearchQuery('')
    }
  }, [open])

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    setUploading(true)
    const formData = new FormData()
    for (let i = 0; i < files.length; i++) {
      formData.append('files', files[i])
    }

    try {
      const res = await fetch('/api/media', {
        method: 'POST',
        body: formData,
      })
      const data = await res.json()
      if (res.ok && data.ok) {
        toast.success(`Uploaded ${data.media.length} media file(s)!`)
        fetchMedia()
        // Auto-select uploaded files
        if (Array.isArray(data.urls)) {
          setSelectedUrls((prev) => (multiple ? [...prev, ...data.urls] : [data.urls[0]]))
        }
      } else {
        toast.error(data.error || 'Upload failed')
      }
    } catch {
      toast.error('Error uploading file')
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const toggleSelectUrl = (url: string) => {
    if (!multiple) {
      setSelectedUrls([url])
      return
    }
    if (selectedUrls.includes(url)) {
      setSelectedUrls(selectedUrls.filter((u) => u !== url))
    } else {
      setSelectedUrls([...selectedUrls, url])
    }
  }

  const handleConfirmAttach = () => {
    if (selectedUrls.length === 0) {
      toast.error('Please select at least 1 image to attach')
      return
    }
    onAttach(selectedUrls)
    onClose()
  }

  const filtered = media.filter((m) => {
    const q = searchQuery.toLowerCase().trim()
    if (!q) return true
    return m.name.toLowerCase().includes(q) || m.url.toLowerCase().includes(q)
  })

  return (
    <Dialog open={open} onOpenChange={(val) => !val && onClose()}>
      <DialogContent className="max-w-4xl max-h-[85vh] flex flex-col rounded-2xl p-5">
        <DialogHeader className="pb-2 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-base font-bold text-gray-900 flex items-center gap-2">
              <Layers className="h-5 w-5 text-sky-600" />
              Media Library — Select Images to Attach
            </DialogTitle>
            <div className="flex items-center gap-2">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                multiple={multiple}
                accept="image/*"
                className="hidden"
              />
              <Button
                type="button"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="h-8 text-xs bg-sky-600 hover:bg-sky-700 text-white font-semibold rounded-lg"
              >
                {uploading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="h-3.5 w-3.5 mr-1" /> Upload New
                  </>
                )}
              </Button>
            </div>
          </div>
          <DialogDescription className="text-xs text-gray-500">
            Click on one or more images from your media library to attach them to the product gallery.
          </DialogDescription>
        </DialogHeader>

        {/* Search bar & selection counter */}
        <div className="py-2 flex items-center justify-between gap-3">
          <div className="relative max-w-sm w-full">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
            <Input
              placeholder="Search library images..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 h-8 text-xs bg-white border-gray-200 rounded-lg"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-gray-700">
              Selected: <strong className="text-sky-600">{selectedUrls.length}</strong> image(s)
            </span>
            {selectedUrls.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSelectedUrls([])}
                className="h-7 text-xs text-rose-600 hover:bg-rose-50"
              >
                Clear
              </Button>
            )}
          </div>
        </div>

        {/* Media Grid */}
        <div className="flex-1 overflow-y-auto py-2 pr-1 min-h-[300px] max-h-[460px]">
          {loading ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-400 gap-2 py-20">
              <Loader2 className="h-7 w-7 animate-spin text-sky-600" />
              <p className="text-xs">Loading media library...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center text-gray-400 space-y-2">
              <ImageIcon className="h-8 w-8 mx-auto text-gray-300" />
              <p className="text-xs font-semibold text-gray-600">No media found</p>
              <p className="text-[11px]">Click "Upload New" to add images directly.</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
              {filtered.map((item) => {
                const isSelected = selectedUrls.includes(item.url)
                return (
                  <div
                    key={item.id}
                    onClick={() => toggleSelectUrl(item.url)}
                    className={`group relative aspect-square rounded-xl overflow-hidden border-2 cursor-pointer transition-all ${
                      isSelected
                        ? 'border-sky-600 ring-2 ring-sky-500/40 shadow-sm'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <img
                      src={item.url}
                      alt={item.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.src = 'https://placehold.co/200x200?text=Preview'
                      }}
                    />
                    {/* Selection Indicator Badge */}
                    <div
                      className={`absolute top-1.5 right-1.5 w-6 h-6 rounded-full flex items-center justify-center shadow-xs transition-all ${
                        isSelected
                          ? 'bg-sky-600 text-white'
                          : 'bg-black/30 text-white/70 group-hover:bg-black/60'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </div>

                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-1.5 text-white">
                      <p className="text-[10px] font-medium truncate">{item.name}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <DialogFooter className="pt-3 border-t border-gray-100 flex items-center justify-between sm:justify-between">
          <Button type="button" variant="outline" size="sm" onClick={onClose} className="text-xs">
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleConfirmAttach}
            disabled={selectedUrls.length === 0}
            className="bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs"
          >
            Attach Selected ({selectedUrls.length})
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
