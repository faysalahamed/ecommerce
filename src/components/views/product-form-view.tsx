'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { useStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  ArrowLeft,
  Check,
  Plus,
  Trash2,
  Image as ImageIcon,
  Sparkles,
  DollarSign,
  Layers,
  ShieldCheck,
  Truck,
  Tag,
  Eye,
  RefreshCw,
  Upload,
  Video,
  Boxes,
  FileText,
  Info,
  Loader2,
  CheckCircle2,
  Percent,
  X,
  ExternalLink,
  Compass,
  Palette,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Search,
  Award,
  ChevronDown,
  Lock,
} from 'lucide-react'
import { toast } from 'sonner'
import { RichDescriptionEditor } from '@/components/ecommerce/rich-description-editor'
import { MediaPickerModal } from '@/components/dashboard/media-manager-panel'
import { hasRight } from '@/lib/permissions'

/**
 * Senior UX/UI Component: Interactive "i" (info) button attached beside labels.
 * Keeps form clean and uncluttered by eliminating paragraphs of text below inputs.
 */
function FieldInfo({ text }: { text: string }) {
  if (!text) return null
  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            className="inline-flex items-center justify-center text-slate-400 hover:text-[#0284C7] p-0.5 rounded-full hover:bg-sky-50 transition-colors cursor-help shrink-0 align-middle ml-1.5 focus:outline-hidden"
            aria-label="Field information"
          >
            <Info className="h-3.5 w-3.5" />
          </button>
        </TooltipTrigger>
        <TooltipContent
          side="top"
          className="max-w-xs bg-slate-900 text-white text-[11px] p-2.5 rounded-lg shadow-xl border border-slate-700 font-normal leading-relaxed z-50"
        >
          {text}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

export interface ProductOptionGroup {
  id: string
  name: string // e.g. "Color Family", "Size", "Storage Capacity"
  values: string[] // e.g. ["Midnight Black", "Royal Blue", "Silver"]
}

export const COMMON_COLOR_PRESETS = [
  { name: 'Black', hex: '#000000' },
  { name: 'White', hex: '#FFFFFF' },
  { name: 'Red', hex: '#EF4444' },
  { name: 'Blue', hex: '#3B82F6' },
  { name: 'Navy Blue', hex: '#1E3A8A' },
  { name: 'Green', hex: '#10B981' },
  { name: 'Olive Green', hex: '#556B2F' },
  { name: 'Silver', hex: '#CBD5E1' },
  { name: 'Gold', hex: '#F59E0B' },
  { name: 'Rose Gold', hex: '#B76E79' },
  { name: 'Grey', hex: '#6B7280' },
  { name: 'Purple', hex: '#8B5CF6' },
]

export function getColorHex(colorName: string): string {
  const c = colorName.toLowerCase().trim()
  if (c.includes('black')) return '#000000'
  if (c.includes('white')) return '#FFFFFF'
  if (c.includes('navy')) return '#1E3A8A'
  if (c.includes('blue')) return '#3B82F6'
  if (c.includes('olive')) return '#556B2F'
  if (c.includes('green')) return '#10B981'
  if (c.includes('rose')) return '#B76E79'
  if (c.includes('gold')) return '#F59E0B'
  if (c.includes('silver')) return '#CBD5E1'
  if (c.includes('grey') || c.includes('gray')) return '#6B7280'
  if (c.includes('red') || c.includes('crimson') || c.includes('maroon')) return '#EF4444'
  if (c.includes('purple') || c.includes('violet')) return '#8B5CF6'
  if (c.includes('pink')) return '#EC4899'
  if (c.includes('yellow')) return '#FBBF24'
  if (c.includes('orange')) return '#F97316'
  if (c.includes('brown')) return '#78350F'
  if (c.includes('teal') || c.includes('cyan')) return '#06B6D4'
  return '#94A3B8'
}

export interface ProductFormViewProps {
  productId?: string
  initialProduct?: any
  categories?: { id: string; name: string }[]
  onCancel?: () => void
  onSuccess?: () => void
}

export function ProductFormView({
  productId,
  initialProduct,
  categories: initialCategories = [],
  onCancel,
  onSuccess,
}: ProductFormViewProps) {
  const navigate = useStore((s) => s.navigate)
  const user = useStore((s) => s.user)

  // Loading existing product state
  const [fetchingProduct, setFetchingProduct] = useState(false)
  const [product, setProduct] = useState<any>(initialProduct || null)

  // Dynamic RBAC & Field-Level Permissions
  const isEditingMode = Boolean(product?.id || productId)
  const isReadOnly = isEditingMode
    ? !hasRight(user?.effectiveRights, 'product.update', user?.role)
    : !hasRight(user?.effectiveRights, 'product.create', user?.role)
  const canEditPrice = !isReadOnly && hasRight(user?.effectiveRights, 'product.field.price', user?.role)
  const canEditPurchasePrice = !isReadOnly && hasRight(user?.effectiveRights, 'product.field.purchasePrice', user?.role)
  const canEditStock = !isReadOnly && hasRight(user?.effectiveRights, 'product.field.stock', user?.role)
  const canEditStatus = !isReadOnly && hasRight(user?.effectiveRights, 'product.field.status', user?.role)

  // Section 1: Basic Information
  const [name, setName] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [brand, setBrand] = useState('No Brand')
  const [model, setModel] = useState('')
  const [status, setStatus] = useState<'ACTIVE' | 'INACTIVE'>('ACTIVE')

  // Categories state
  const [categories, setCategories] = useState<{ id: string; name: string }[]>(initialCategories)
  const [quickCatOpen, setQuickCatOpen] = useState(false)
  const [quickCatName, setQuickCatName] = useState('')
  const [quickCatLoading, setQuickCatLoading] = useState(false)
  const [categorySearch, setCategorySearch] = useState('')
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false)

  // Brand Management & Search state
  const [brandList, setBrandList] = useState<{ id: string; name: string; logo?: string | null }[]>([])
  const [brandSearch, setBrandSearch] = useState('')
  const [brandDropdownOpen, setBrandDropdownOpen] = useState(false)

  // Media Library Picker state
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false)

  // Fetch managed brands
  useEffect(() => {
    fetch('/api/brands?all=true')
      .then((r) => r.json())
      .then((d) => {
        if (d.ok && Array.isArray(d.brands)) setBrandList(d.brands)
      })
      .catch(() => {})
  }, [])

  const filteredCategories = useMemo(() => {
    const q = categorySearch.toLowerCase().trim()
    if (!q) return categories
    return categories.filter((c) => c.name.toLowerCase().includes(q))
  }, [categories, categorySearch])

  const selectedCategory = useMemo(() => {
    return categories.find((c) => c.id === categoryId) || null
  }, [categories, categoryId])

  const filteredBrands = useMemo(() => {
    const q = brandSearch.toLowerCase().trim()
    if (!q) return brandList
    return brandList.filter((b) => b.name.toLowerCase().includes(q))
  }, [brandList, brandSearch])

  // Section 2: Media & Gallery
  const [images, setImages] = useState<string[]>([])
  const [imageUrlInput, setImageUrlInput] = useState('')
  const [videoUrl, setVideoUrl] = useState('')
  const [uploadingImages, setUploadingImages] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Section 2: Product Options & Color Family
  const [options, setOptions] = useState<ProductOptionGroup[]>([])
  const [optionInputMap, setOptionInputMap] = useState<Record<string, string>>({})

  // Section 3: Pricing, Purchase Value & Inventory
  const [price, setPrice] = useState('')
  const [comparePrice, setComparePrice] = useState('')
  const [purchasePrice, setPurchasePrice] = useState('')
  const [allowLossSale, setAllowLossSale] = useState(false)
  const [affiliateProfitPercent, setAffiliateProfitPercent] = useState('0')
  const [stock, setStock] = useState('50')
  const [sku, setSku] = useState('')
  const [isFlashSale, setIsFlashSale] = useState(false)
  const [isFeatured, setIsFeatured] = useState(false)

  // Section 4: Specifications & Highlights
  const [highlights, setHighlights] = useState<string[]>([
    'High quality and durable materials',
    '100% Brand new and authentic',
    'Reliable nationwide warranty',
  ])
  const [highlightInput, setHighlightInput] = useState('')
  const [whatsInTheBox, setWhatsInTheBox] = useState('1 x Product, 1 x User Manual')
  const [material, setMaterial] = useState('')
  const [gender, setGender] = useState('Unisex')
  const [recommendedAge, setRecommendedAge] = useState('All Ages')

  // Section 5: Detailed Description
  const [description, setDescription] = useState('')
  const [previewDesc, setPreviewDesc] = useState(false)

  // Section 6: Shipping, Dimensions & Warranty
  const [packageWeight, setPackageWeight] = useState('0.25')
  const [dimLength, setDimLength] = useState('15')
  const [dimWidth, setDimWidth] = useState('10')
  const [dimHeight, setDimHeight] = useState('5')
  const [warrantyType, setWarrantyType] = useState('Local Seller Warranty')
  const [warrantyPeriod, setWarrantyPeriod] = useState('1 Year')
  const [warrantyPolicy, setWarrantyPolicy] = useState('Covers manufacturing defects only')
  const [returnPolicy, setReturnPolicy] = useState('14 days easy return')

  // Saving state
  const [saving, setSaving] = useState(false)

  // Floating Left Navigation sections definition & active state
  const [activeSection, setActiveSection] = useState<string>('sec-basic')

  const navSections = [
    { id: 'sec-basic', label: 'Basic Info', step: '1', icon: Boxes },
    { id: 'sec-options', label: 'Options & Color Family', step: '2', icon: Palette },
    { id: 'sec-desc', label: 'Description & Highlights', step: '3', icon: FileText },
    { id: 'sec-shipping', label: 'Shipping & Warranty', step: '4', icon: Truck },
    { id: 'sec-price', label: 'Price, Profit & Stock', step: '5', icon: DollarSign },
    { id: 'sec-gallery', label: 'Product Gallery', step: '6', icon: ImageIcon },
    { id: 'sec-promotions', label: 'Promotions & Badges', step: '7', icon: Tag },
  ]

  const scrollToSection = (id: string) => {
    setActiveSection(id)
    const el = document.getElementById(id)
    if (el) {
      const yOffset = -90
      const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset
      window.scrollTo({ top: y, behavior: 'smooth' })
    }
  }

  // Scroll spy to highlight active section in floating navigation
  useEffect(() => {
    const handleScroll = () => {
      const scrollPos = window.scrollY + 140
      const sectionIds = ['sec-basic', 'sec-options', 'sec-desc', 'sec-shipping', 'sec-price', 'sec-gallery', 'sec-promotions']
      for (let i = sectionIds.length - 1; i >= 0; i--) {
        const el = document.getElementById(sectionIds[i])
        if (el && el.offsetTop <= scrollPos) {
          setActiveSection(sectionIds[i])
          break
        }
      }
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Calculate form completion score for floating left nav
  const completionPercent = useMemo(() => {
    let score = 0
    if (name.trim()) score += 20
    if (categoryId) score += 20
    if (price && parseFloat(price) > 0) score += 20
    if (images.length > 0) score += 20
    if (description.trim()) score += 10
    if (highlights.length > 0) score += 10
    return Math.min(score, 100)
  }, [name, categoryId, price, images, description, highlights])

  // Fetch categories if not passed
  useEffect(() => {
    if (categories.length === 0) {
      fetch('/api/categories')
        .then((r) => r.json())
        .then((d) => {
          if (d.categories && d.categories.length > 0) {
            setCategories(d.categories)
            if (!categoryId) setCategoryId(d.categories[0].id)
          }
        })
        .catch(() => {})
    }
  }, [categories.length, categoryId])

  // Fetch product if productId is provided
  useEffect(() => {
    if (productId && !initialProduct) {
      setFetchingProduct(true)
      fetch(`/api/products/${productId}`)
        .then((r) => r.json())
        .then((data) => {
          if (data?.product) {
            setProduct(data.product)
          }
        })
        .catch(() => {
          toast.error('Failed to load product details')
        })
        .finally(() => {
          setFetchingProduct(false)
        })
    }
  }, [productId, initialProduct])

  // Populate form fields from product
  useEffect(() => {
    if (product) {
      setName(product.name || '')
      setCategoryId(product.categoryId || '')
      setImages(product.images || [])
      setPrice(String(product.price || ''))
      setComparePrice(product.comparePrice ? String(product.comparePrice) : '')
      setPurchasePrice(product.purchasePrice ? String(product.purchasePrice) : '')
      setAllowLossSale(Boolean(product.allowLossSale))
      setAffiliateProfitPercent(
        product.affiliateProfitPercent !== undefined && product.affiliateProfitPercent !== null
          ? String(product.affiliateProfitPercent)
          : '0'
      )
      if (product.options) {
        if (Array.isArray(product.options)) {
          setOptions(product.options)
        } else if (typeof product.options === 'string') {
          try {
            const parsed = JSON.parse(product.options)
            if (Array.isArray(parsed)) setOptions(parsed)
          } catch {}
        }
      }
      setStock(String(product.stock ?? '50'))
      setBrand(product.brand || 'No Brand')
      setModel(product.model || '')
      setSku(product.sku || '')
      setStatus(product.status || 'ACTIVE')
      setDescription(product.description || '')
      setIsFlashSale(Boolean(product.isFlashSale))
      setIsFeatured(Boolean(product.isFeatured))
      setWhatsInTheBox(product.whatsInTheBox ?? '')
      setWarrantyType(product.warrantyType ?? 'Local Seller Warranty')
      setWarrantyPeriod(product.warrantyPeriod ?? '1 Year')
      setWarrantyPolicy(product.warrantyPolicy ?? '')
      setReturnPolicy(product.returnPolicy ?? '')
      setPackageWeight(product.packageWeight ? String(product.packageWeight) : '0.25')
      setVideoUrl(product.videoUrl || '')

      if (product.highlights) {
        try {
          const parsed = JSON.parse(product.highlights)
          if (Array.isArray(parsed)) setHighlights(parsed)
          else setHighlights(product.highlights.split('\n').filter(Boolean))
        } catch {
          setHighlights(product.highlights.split('\n').filter(Boolean))
        }
      }

      if (product.packageDimensions) {
        const parts = product.packageDimensions.split('x').map((s: string) => s.trim().replace('cm', ''))
        if (parts.length === 3) {
          setDimLength(parts[0])
          setDimWidth(parts[1])
          setDimHeight(parts[2])
        }
      }
    } else {
      // Defaults for new product
      if (!sku) {
        setSku(`SKU-${Math.floor(100000 + Math.random() * 900000)}`)
      }
    }
  }, [product])

  // Calculate discount percent
  const discountPercent = useMemo(() => {
    const p = parseFloat(price)
    const cp = parseFloat(comparePrice)
    if (!isNaN(p) && !isNaN(cp) && cp > p) {
      return Math.round(((cp - p) / cp) * 100)
    }
    return 0
  }, [price, comparePrice])

  // Real-time Gross Profit and Margin calculation
  const profitStats = useMemo(() => {
    const p = parseFloat(price)
    const pp = parseFloat(purchasePrice)
    if (isNaN(p) || isNaN(pp)) return null
    const grossProfit = p - pp
    const margin = p > 0 ? (grossProfit / p) * 100 : 0
    const markup = pp > 0 ? (grossProfit / pp) * 100 : 0
    return {
      grossProfit,
      margin,
      markup,
      isLoss: grossProfit < 0,
      isBreakEven: grossProfit === 0,
    }
  }, [price, purchasePrice])

  // Image helpers
  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim()
    if (!trimmed) return
    if (images.includes(trimmed)) {
      toast.info('Image URL is already added to gallery')
      return
    }
    setImages([...images, trimmed])
    setImageUrlInput('')
  }

  const handleRemoveImage = (index: number) => {
    setImages(images.filter((_, i) => i !== index))
  }

  const handleSetPrimaryImage = (index: number) => {
    if (index === 0) return
    const reordered = [...images]
    const [selected] = reordered.splice(index, 1)
    reordered.unshift(selected)
    setImages(reordered)
    toast.success('Set as primary cover image')
  }

  const handleAddRandomImages = () => {
    const seeds = [
      Math.random().toString(36).substring(2, 7),
      Math.random().toString(36).substring(2, 7),
      Math.random().toString(36).substring(2, 7),
    ]
    const demoPics = seeds.map(
      (s) => `https://images.unsplash.com/photo-${1523275335684 + Math.floor(Math.random() * 1000)}?w=600&auto=format&fit=crop&q=80`
    )
    setImages((prev) => [...prev, ...demoPics])
    toast.success('Added 3 demo product photos')
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return
    setUploadingImages(true)
    try {
      const readFileAsDataUrl = (file: File): Promise<string> =>
        new Promise((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(reader.result as string)
          reader.onerror = reject
          reader.readAsDataURL(file)
        })

      const loadedUrls = await Promise.all(Array.from(files).map(readFileAsDataUrl))
      setImages((prev) => [...prev, ...loadedUrls])
      toast.success(`Added ${loadedUrls.length} image(s) to gallery`)
    } catch {
      toast.error('Failed to process image files')
    } finally {
      setUploadingImages(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  // Option Group helpers
  const handleAddOptionGroup = (groupName: string = 'Color Family') => {
    const trimmed = groupName.trim()
    if (!trimmed) return
    const id = `opt-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`
    setOptions((prev) => [...prev, { id, name: trimmed, values: [] }])
  }

  const handleRemoveOptionGroup = (groupId: string) => {
    setOptions((prev) => prev.filter((g) => g.id !== groupId))
  }

  const handleAddOptionValue = (groupId: string, val: string) => {
    const trimmed = val.trim()
    if (!trimmed) return
    setOptions((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g
        if (g.values.includes(trimmed)) return g
        return { ...g, values: [...g.values, trimmed] }
      })
    )
    setOptionInputMap((prev) => ({ ...prev, [groupId]: '' }))
  }

  const handleRemoveOptionValue = (groupId: string, valIndex: number) => {
    setOptions((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g
        return { ...g, values: g.values.filter((_, idx) => idx !== valIndex) }
      })
    )
  }

  // Highlight list helpers
  const handleAddHighlight = () => {
    const trimmed = highlightInput.trim()
    if (trimmed && !highlights.includes(trimmed)) {
      setHighlights([...highlights, trimmed])
      setHighlightInput('')
    }
  }

  const handleRemoveHighlight = (index: number) => {
    setHighlights(highlights.filter((_, i) => i !== index))
  }

  // Quick category creation
  const handleCreateCategory = async () => {
    if (!quickCatName.trim()) {
      toast.error('Please enter a category name')
      return
    }
    setQuickCatLoading(true)
    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: quickCatName.trim(), icon: 'tag' }),
      })
      const data = await res.json()
      if (res.ok && data.category) {
        toast.success(`Category "${data.category.name}" created!`)
        setCategories((prev) => [...prev, { id: data.category.id, name: data.category.name }])
        setCategoryId(data.category.id)
        setQuickCatName('')
        setQuickCatOpen(false)
      } else {
        toast.error(data.error || 'Failed to create category')
      }
    } catch {
      toast.error('Network error creating category')
    } finally {
      setQuickCatLoading(false)
    }
  }

  // Save / Publish product
  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()

    if (isReadOnly) {
      toast.error('Read-only access: You have view permission only and cannot update this product.')
      return
    }

    // Validation
    if (!name.trim()) {
      toast.error('Product Title is required')
      scrollToSection('sec-basic')
      return
    }
    if (!categoryId) {
      toast.error('Please select a Category')
      scrollToSection('sec-basic')
      return
    }
    if (images.length === 0) {
      toast.error('Please add at least 1 Product Image')
      scrollToSection('sec-gallery')
      return
    }
    const parsedPrice = parseFloat(price)
    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      toast.error('Please enter a valid Sales Price')
      scrollToSection('sec-price')
      return
    }

    const parsedPurchasePrice = purchasePrice ? parseFloat(purchasePrice) : null
    if (parsedPurchasePrice !== null && !isNaN(parsedPurchasePrice)) {
      if (parsedPrice < parsedPurchasePrice && !allowLossSale) {
        toast.error(
          `Sales Price (৳${parsedPrice}) cannot be less than Purchase Value (৳${parsedPurchasePrice}). Enable 'Allow Sale Below Purchase Value' if you want to sell at a clearance loss.`
        )
        scrollToSection('sec-price')
        return
      }
    }

    if (!description.trim()) {
      toast.error('Detailed Product Description is required')
      scrollToSection('sec-desc')
      return
    }

    setSaving(true)
    try {
      const packageDimensions = `${dimLength} x ${dimWidth} x ${dimHeight} cm`
      const payload = {
        name: name.trim(),
        categoryId,
        images,
        brand: brand.trim() || 'No Brand',
        model: model.trim() || null,
        sku: sku.trim() || null,
        price: parsedPrice,
        comparePrice: comparePrice ? parseFloat(comparePrice) : null,
        purchasePrice: parsedPurchasePrice,
        allowLossSale,
        affiliateProfitPercent: affiliateProfitPercent
          ? Math.min(100, Math.max(0, parseFloat(affiliateProfitPercent) || 0))
          : 0,
        options: options.filter((o) => o.name.trim() && o.values.length > 0),
        stock: parseInt(stock, 10) || 0,
        status,
        description: description.trim(),
        highlights: JSON.stringify(highlights),
        whatsInTheBox: whatsInTheBox.trim(),
        packageWeight: parseFloat(packageWeight) || 0.25,
        packageDimensions,
        warrantyType: warrantyType || null,
        warrantyPeriod: warrantyPeriod || null,
        warrantyPolicy: warrantyPolicy.trim(),
        returnPolicy: returnPolicy.trim(),
        videoUrl: videoUrl.trim() || null,
        // Only allow isFlashSale to be true if there is an active discount offer (comparePrice > price)
        isFlashSale: Boolean(isFlashSale && comparePrice && parseFloat(comparePrice) > parsedPrice),
        isFeatured,
      }

      const url = product?.id ? `/api/products/${product.id}` : '/api/products'
      const method = product?.id ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Failed to save product')
        return
      }

      toast.success(product?.id ? 'Product updated successfully!' : 'Product published to store!')

      if (onSuccess) {
        onSuccess()
      } else if (onCancel) {
        onCancel()
      } else {
        navigate({ name: 'dashboard' })
      }
    } catch {
      toast.error('An error occurred while saving the product')
    } finally {
      setSaving(false)
    }
  }

  const handleBack = () => {
    if (onCancel) {
      onCancel()
    } else {
      navigate({ name: 'dashboard' })
    }
  }

  if (fetchingProduct) {
    return (
      <div className="container mx-auto px-4 py-16 flex flex-col items-center justify-center space-y-3">
        <Loader2 className="h-8 w-8 text-[#0284C7] animate-spin" />
        <p className="text-xs text-slate-500 font-medium">Loading product data...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-16">
      {/* ========================================================================= */}
      {/* 1. TOP STICKY HEADER & BREADCRUMBS                                       */}
      {/* ========================================================================= */}
      <div className="sticky top-0 z-30 bg-white border-b border-[#E2E8F0] shadow-xs">
        <div className="max-w-[1300px] mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleBack}
              className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition shrink-0"
              title="Return to products"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                <button
                  type="button"
                  onClick={handleBack}
                  className="hover:text-[#0284C7] transition"
                >
                  Dashboard
                </button>
                <span>/</span>
                <button
                  type="button"
                  onClick={handleBack}
                  className="hover:text-[#0284C7] transition"
                >
                  Products
                </button>
                <span>/</span>
                <span className="text-slate-800 font-semibold truncate">
                  {product?.id ? 'Edit Product' : 'Add New Product'}
                </span>
              </div>
              <h1 className="text-base sm:text-lg font-extrabold text-[#1E293B] truncate mt-0.5">
                {product?.id ? `Edit: ${name || 'Product'}` : 'Create New Marketplace Listing'}
              </h1>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleBack}
              className="text-xs h-9 px-3.5 text-slate-600 border-[#E2E8F0] hover:bg-slate-50"
            >
              {isReadOnly ? 'Back' : 'Discard'}
            </Button>
            {isReadOnly ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 px-3 py-1.5 rounded-xl">
                <Lock className="h-3.5 w-3.5 text-amber-600" /> View-Only Access
              </span>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={() => handleSubmit()}
                disabled={saving}
                className="text-xs h-9 px-4.5 bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold shadow-xs transition"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Check className="h-3.5 w-3.5 mr-1.5" />
                    {product?.id ? 'Update Product' : 'Publish Product'}
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. MOBILE / TABLET HORIZONTAL SECTION NAVIGATION BAR                      */}
      {/* ========================================================================= */}
      <div className="lg:hidden sticky top-[61px] z-20 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0] px-4 py-2.5 overflow-x-auto scrollbar-none flex items-center gap-2 shadow-2xs">
        {navSections.map((sec) => {
          const Icon = sec.icon
          const isActive = activeSection === sec.id
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => scrollToSection(sec.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-[#0284C7] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{sec.label}</span>
            </button>
          )
        })}
      </div>

      {/* ========================================================================= */}
      {/* 3. MAIN FORM LAYOUT WITH FLOATING LEFT NAVIGATION (Desktop)               */}
      {/* ========================================================================= */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
        {isReadOnly && (
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center gap-3 text-xs shadow-2xs">
            <Lock className="h-4 w-4 text-amber-600 shrink-0" />
            <div>
              <strong>View-Only Permission Active:</strong> You can inspect all permitted product information, but your account does not have the{' '}
              <code className="bg-amber-100 px-1.5 py-0.5 rounded font-mono">product.update</code> right to modify or save changes.
            </div>
          </div>
        )}
        <form onSubmit={handleSubmit} className="flex flex-col lg:flex-row gap-6 items-start">
          <fieldset disabled={isReadOnly} className="contents">
          
          {/* ======================================================================= */}
          {/* FLOATING LEFT SIDEBAR NAVIGATION (Desktop)                              */}
          {/* ======================================================================= */}
          <aside className="hidden lg:block w-56 xl:w-60 shrink-0 sticky top-24 self-start max-h-[calc(100vh-7rem)] overflow-y-auto z-20 space-y-4">
            <div className="bg-white/95 backdrop-blur-md rounded-2xl border border-[#E2E8F0] shadow-lg shadow-slate-900/5 p-4 space-y-3.5">
              <div className="flex items-center justify-between pb-2.5 border-b border-[#E2E8F0]">
                <div className="text-xs font-black text-[#1E293B] uppercase tracking-wider flex items-center gap-1.5">
                  <Compass className="h-4 w-4 text-[#0284C7]" /> Quick Navigation
                </div>
                <span className="text-[10px] font-bold bg-[#F0F9FF] text-[#0284C7] px-2 py-0.5 rounded-full">
                  {completionPercent}%
                </span>
              </div>

              {/* Progress bar */}
              <div className="space-y-1">
                <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-[#0284C7] h-full transition-all duration-300 rounded-full"
                    style={{ width: `${completionPercent}%` }}
                  />
                </div>
                <div className="text-[10px] text-slate-400 text-right">
                  {completionPercent === 100 ? 'Ready to publish' : 'Required fields filled'}
                </div>
              </div>

              {/* Navigation links */}
              <nav className="space-y-1">
                {navSections.map((sec) => {
                  const Icon = sec.icon
                  const isActive = activeSection === sec.id
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => scrollToSection(sec.id)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition text-left group cursor-pointer ${
                        isActive
                          ? 'bg-[#F0F9FF] text-[#0284C7] font-bold border border-sky-200'
                          : 'text-[#64748B] hover:text-[#1E293B] hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#0284C7]' : 'text-slate-400 group-hover:text-slate-600'}`} />
                        <span className="truncate">{sec.label}</span>
                      </div>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-mono ${isActive ? 'bg-sky-200 text-[#075985]' : 'text-slate-400 bg-slate-100'}`}>
                        {sec.step}
                      </span>
                    </button>
                  )
                })}
              </nav>

              {/* Quick Save Trigger */}
              <div className="pt-2 border-t border-[#E2E8F0] space-y-2">
                <Button
                  type="submit"
                  disabled={saving}
                  size="sm"
                  className="w-full h-9 bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold text-xs rounded-xl shadow-xs"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin mr-1.5" /> Saving...
                    </>
                  ) : (
                    <>
                      <Check className="h-3.5 w-3.5 mr-1.5" />
                      {product?.id ? 'Save Changes' : 'Publish Product'}
                    </>
                  )}
                </Button>
                <button
                  type="button"
                  onClick={handleBack}
                  className="w-full text-center text-xs text-slate-500 hover:text-slate-800 transition py-1"
                >
                  Discard &amp; Exit
                </button>
              </div>
            </div>
          </aside>

          {/* ======================================================================= */}
          {/* MAIN FORM GRID (Center Content + Right Merchandising Sidebar)           */}
          {/* ======================================================================= */}
          <div className="flex-1 min-w-0 grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            
            {/* ===================================================================== */}
            {/* PRIMARY COLUMN (7 OF 12 COLS): BASIC INFO, DESCRIPTION, SHIPPING      */}
            {/* ===================================================================== */}
            <div className="xl:col-span-7 space-y-6">
              
              {/* CARD 1: BASIC INFORMATION */}
              <div id="sec-basic" className="scroll-mt-24 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-[#F0F9FF] text-[#0284C7] flex items-center justify-center">
                    <Boxes className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-[#1E293B]">Basic Information</h2>
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-[#0284C7] bg-[#F0F9FF] px-2.5 py-0.5 rounded-full">
                  Step 1
                </span>
              </div>

              {/* Product Title */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Label className="text-xs font-bold text-[#1E293B]">Product Title / Name *</Label>
                    <FieldInfo text="A descriptive, keyword-rich title helps buyers discover your item in marketplace search." />
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono">{name.length}/255</span>
                </div>
                <Input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Wireless Bluetooth 5.3 Over-Ear Headphones with Active Noise Cancelling"
                  className="h-10 text-xs sm:text-sm bg-white border-[#E2E8F0] focus-visible:ring-[#0284C7] focus-visible:border-[#0284C7] rounded-xl"
                  required
                />
              </div>

              {/* Category & Brand row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Searchable Category Selection */}
                <div className="space-y-1.5 relative">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <Label className="text-xs font-bold text-[#1E293B]">Category *</Label>
                      <FieldInfo text="Accurate category classification ensures proper search indexing and correct delivery channel assignment." />
                    </div>
                    <button
                      type="button"
                      onClick={() => setQuickCatOpen(true)}
                      className="text-[11px] font-bold text-[#0284C7] hover:underline"
                    >
                      + New
                    </button>
                  </div>

                  {/* Trigger Button */}
                  <button
                    type="button"
                    onClick={() => setCategoryDropdownOpen((prev) => !prev)}
                    className="w-full h-10 px-3 bg-white border border-sky-200 rounded-xl text-left flex items-center justify-between text-xs sm:text-sm hover:border-sky-300 transition"
                  >
                    <span className={selectedCategory ? 'font-semibold text-gray-900 truncate' : 'text-gray-400'}>
                      {selectedCategory ? `📦 ${selectedCategory.name}` : 'Select Category...'}
                    </span>
                    <ChevronDown className="h-4 w-4 text-gray-400 shrink-0" />
                  </button>

                  {/* Searchable Dropdown Overlay */}
                  {categoryDropdownOpen && (
                    <div className="absolute z-50 left-0 right-0 top-full mt-1 bg-white rounded-xl border border-sky-200 shadow-xl p-2 space-y-2">
                      <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                        <Input
                          type="text"
                          placeholder="Search categories..."
                          value={categorySearch}
                          onChange={(e) => setCategorySearch(e.target.value)}
                          autoFocus
                          className="pl-8 h-8 text-xs bg-slate-50 border-gray-200 rounded-lg"
                        />
                        {categorySearch && (
                          <button
                            type="button"
                            onClick={() => setCategorySearch('')}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
                          >
                            ✕
                          </button>
                        )}
                      </div>

                      <div className="max-h-48 overflow-y-auto divide-y divide-gray-50 text-xs">
                        {filteredCategories.length === 0 ? (
                          <div className="p-3 text-center text-gray-400 text-xs">
                            No category found matching &quot;{categorySearch}&quot;.
                          </div>
                        ) : (
                          filteredCategories.map((c) => {
                            const isSelected = c.id === categoryId
                            return (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => {
                                  setCategoryId(c.id)
                                  setCategoryDropdownOpen(false)
                                  setCategorySearch('')
                                }}
                                className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between hover:bg-sky-50 transition ${
                                  isSelected ? 'bg-sky-50 text-sky-700 font-bold' : 'text-gray-700'
                                }`}
                              >
                                <span className="truncate">{c.name}</span>
                                {isSelected && <Check className="h-3.5 w-3.5 text-sky-600 shrink-0" />}
                              </button>
                            )
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Searchable Brand Selection */}
                <div className="space-y-1.5 relative">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <Label className="text-xs font-bold text-[#1E293B]">Brand Name</Label>
                      <FieldInfo text="Official brand name builds buyer trust. Search managed brands or use a custom brand." />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setBrand('No Brand')
                        setBrandDropdownOpen(false)
                      }}
                      className="text-[11px] font-medium text-slate-500 hover:text-slate-800"
                    >
                      Set &quot;No Brand&quot;
                    </button>
                  </div>

                  {/* Trigger Button */}
                  <button
                    type="button"
                    onClick={() => {
                      setBrandDropdownOpen((prev) => !prev)
                      setBrandSearch('')
                    }}
                    className="w-full h-10 px-3 bg-white border border-[#E2E8F0] hover:border-sky-300 rounded-xl text-left flex items-center justify-between text-xs sm:text-sm transition"
                  >
                    <span className="font-semibold text-gray-900 truncate flex items-center gap-1.5">
                      <Award className="h-3.5 w-3.5 text-sky-600 shrink-0" />
                      {brand || 'No Brand'}
                    </span>
                    <ChevronDown className="h-4 w-4 text-gray-400 shrink-0" />
                  </button>

                  {brandDropdownOpen && (
                    <div className="absolute z-50 left-0 right-0 top-full mt-1 bg-white rounded-xl border border-sky-200 shadow-xl p-2 space-y-2">
                      {/* Search Brands Input */}
                      <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                        <Input
                          type="text"
                          placeholder="Search brands..."
                          value={brandSearch}
                          onChange={(e) => setBrandSearch(e.target.value)}
                          autoFocus
                          className="pl-8 pr-7 h-8 text-xs bg-slate-50 border-gray-200 rounded-lg"
                        />
                        {brandSearch && (
                          <button
                            type="button"
                            onClick={() => setBrandSearch('')}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
                          >
                            ✕
                          </button>
                        )}
                      </div>

                      <div className="max-h-48 overflow-y-auto divide-y divide-gray-50 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            setBrand('No Brand')
                            setBrandDropdownOpen(false)
                            setBrandSearch('')
                          }}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between hover:bg-slate-50 text-xs font-medium ${
                            brand === 'No Brand' ? 'bg-slate-100 text-slate-900 font-bold' : 'text-slate-600'
                          }`}
                        >
                          <span>🚫 No Brand</span>
                          {brand === 'No Brand' && <Check className="h-3.5 w-3.5 text-sky-600 shrink-0" />}
                        </button>

                        {filteredBrands.map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => {
                              setBrand(b.name)
                              setBrandDropdownOpen(false)
                              setBrandSearch('')
                            }}
                            className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between hover:bg-sky-50 transition ${
                              brand.toLowerCase() === b.name.toLowerCase()
                                ? 'bg-sky-50 text-sky-700 font-bold'
                                : 'text-gray-800'
                            }`}
                          >
                            <span className="truncate">{b.name}</span>
                            {brand.toLowerCase() === b.name.toLowerCase() && (
                              <Check className="h-3.5 w-3.5 text-sky-600 shrink-0" />
                            )}
                          </button>
                        ))}

                        {/* Allow using typed custom brand if not found */}
                        {brandSearch.trim() &&
                          !brandList.some((b) => b.name.toLowerCase() === brandSearch.trim().toLowerCase()) && (
                            <button
                              type="button"
                              onClick={() => {
                                setBrand(brandSearch.trim())
                                setBrandDropdownOpen(false)
                                setBrandSearch('')
                              }}
                              className="w-full text-left px-2.5 py-2 rounded-lg text-sky-700 bg-sky-50/70 hover:bg-sky-100 font-semibold flex items-center gap-1.5 mt-1"
                            >
                              <Plus className="h-3.5 w-3.5 shrink-0" />
                              <span>Use &quot;{brandSearch.trim()}&quot;</span>
                            </button>
                          )}

                        {filteredBrands.length === 0 && !brandSearch.trim() && (
                          <div className="p-3 text-center text-gray-400 text-xs">
                            No managed brands found.
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Model / Series */}
              <div className="space-y-1.5">
                <div className="flex items-center">
                  <Label className="text-xs font-bold text-[#1E293B]">Model / Edition</Label>
                  <FieldInfo text="Specific model number, series name, or revision to distinguish from other variants." />
                </div>
                <Input
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="e.g. WH-1000XM5 / 2024 Edition"
                  className="h-10 text-xs sm:text-sm bg-white border-[#E2E8F0] rounded-xl"
                />
              </div>
            </div>

            {/* CARD 2: PRODUCT OPTIONS & COLOR FAMILY */}
            <div id="sec-options" className="scroll-mt-24 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-[#F0F9FF] text-[#0284C7] flex items-center justify-center">
                    <Palette className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-[#1E293B]">Product Options &amp; Color Family</h2>
                    <p className="text-[11px] text-slate-500">Configure choices for buyers such as color family, size, or capacity.</p>
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-[#0284C7] bg-[#F0F9FF] px-2.5 py-0.5 rounded-full">
                  Step 2
                </span>
              </div>

              {/* Quick Preset Buttons */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold text-[#1E293B]">Add Product Options / Variants</Label>
                  <span className="text-[11px] text-slate-400">e.g. Color Family, Size</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleAddOptionGroup('Color Family')}
                    className="h-8 text-xs font-semibold bg-white border-sky-200 text-sky-700 hover:bg-sky-50 rounded-lg flex items-center gap-1.5"
                  >
                    <Palette className="h-3.5 w-3.5 text-sky-600" /> + Add Color Family
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleAddOptionGroup('Size')}
                    className="h-8 text-xs font-semibold bg-white border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg flex items-center gap-1.5"
                  >
                    <Plus className="h-3.5 w-3.5 text-slate-500" /> + Add Size
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleAddOptionGroup('Storage / Capacity')}
                    className="h-8 text-xs font-semibold bg-white border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg flex items-center gap-1.5"
                  >
                    <Plus className="h-3.5 w-3.5 text-slate-500" /> + Add Storage / Capacity
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const customName = prompt('Enter custom option name (e.g. Flavor, Material, Style):')
                      if (customName && customName.trim()) handleAddOptionGroup(customName.trim())
                    }}
                    className="h-8 text-xs font-semibold bg-white border-dashed border-slate-300 text-slate-600 hover:bg-slate-50 rounded-lg flex items-center gap-1.5"
                  >
                    <Plus className="h-3.5 w-3.5" /> + Custom Option
                  </Button>
                </div>
              </div>

              {/* Render Configured Option Groups */}
              {options.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 text-center">
                  <Layers className="h-6 w-6 text-slate-400 mx-auto mb-1.5" />
                  <p className="text-xs font-semibold text-slate-700">No product options or color family added yet</p>
                  <p className="text-[11px] text-slate-500 max-w-md mx-auto mt-0.5">
                    If this product comes in different colors or specifications, click <strong>"+ Add Color Family"</strong> above to give your customers interactive choices.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {options.map((group) => {
                    const isColor = group.name.toLowerCase().includes('color')
                    const currentInput = optionInputMap[group.id] || ''

                    return (
                      <div
                        key={group.id}
                        className="p-4 rounded-xl border border-sky-100 bg-gradient-to-b from-sky-50/40 to-white space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-sky-500" />
                            <Input
                              type="text"
                              value={group.name}
                              onChange={(e) => {
                                const newName = e.target.value
                                setOptions((prev) =>
                                  prev.map((g) => (g.id === group.id ? { ...g, name: newName } : g))
                                )
                              }}
                              className="h-8 font-bold text-xs text-slate-800 bg-white border-slate-200 w-44 rounded-lg"
                              placeholder="Option Name"
                            />
                            {isColor && (
                              <span className="text-[10px] font-bold text-sky-700 bg-sky-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                                <Palette className="h-2.5 w-2.5" /> Color Family
                              </span>
                            )}
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveOptionGroup(group.id)}
                            className="h-7 px-2 text-rose-600 hover:text-rose-700 hover:bg-rose-50 text-xs"
                          >
                            <Trash2 className="h-3.5 w-3.5 mr-1" /> Remove
                          </Button>
                        </div>

                        {/* Quick Color Presets if Color Family */}
                        {isColor && (
                          <div className="space-y-1">
                            <span className="text-[10px] font-semibold text-slate-500">Quick Colors (Click to add):</span>
                            <div className="flex flex-wrap gap-1.5">
                              {COMMON_COLOR_PRESETS.map((color) => {
                                const alreadyAdded = group.values.includes(color.name)
                                return (
                                  <button
                                    key={color.name}
                                    type="button"
                                    disabled={alreadyAdded}
                                    onClick={() => handleAddOptionValue(group.id, color.name)}
                                    className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md border transition-all ${
                                      alreadyAdded
                                        ? 'bg-slate-100 text-slate-400 border-slate-200 opacity-60 cursor-not-allowed'
                                        : 'bg-white text-slate-700 border-slate-200 hover:border-sky-300 hover:bg-sky-50'
                                    }`}
                                  >
                                    <span
                                      className="w-2.5 h-2.5 rounded-full border border-slate-300 shadow-2xs"
                                      style={{ backgroundColor: color.hex }}
                                    />
                                    {color.name}
                                  </button>
                                )
                              })}
                            </div>
                          </div>
                        )}

                        {/* Add value input bar */}
                        <div className="flex gap-2">
                          <Input
                            type="text"
                            value={currentInput}
                            onChange={(e) =>
                              setOptionInputMap((prev) => ({ ...prev, [group.id]: e.target.value }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault()
                                handleAddOptionValue(group.id, currentInput)
                              }
                            }}
                            placeholder={
                              isColor
                                ? "Type color name (e.g. Midnight Black, Forest Green) & Enter..."
                                : `Add ${group.name} option (e.g. XL, 256GB)...`
                            }
                            className="h-8 text-xs bg-white border-slate-200 rounded-lg"
                          />
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleAddOptionValue(group.id, currentInput)}
                            className="h-8 px-3 bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-semibold rounded-lg shrink-0"
                          >
                            <Plus className="h-3 w-3 mr-1" /> Add
                          </Button>
                        </div>

                        {/* Tag Chips for Added Values */}
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {group.values.length === 0 ? (
                            <span className="text-[11px] text-slate-400 italic">No choices added for {group.name} yet.</span>
                          ) : (
                            group.values.map((val, idx) => (
                              <span
                                key={idx}
                                className="inline-flex items-center gap-1.5 text-xs font-medium bg-white text-slate-800 border border-slate-300 px-2.5 py-1 rounded-lg shadow-2xs"
                              >
                                {isColor && (
                                  <span
                                    className="w-3 h-3 rounded-full border border-slate-300 shadow-2xs shrink-0"
                                    style={{ backgroundColor: getColorHex(val) }}
                                  />
                                )}
                                <span>{val}</span>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveOptionValue(group.id, idx)}
                                  className="text-slate-400 hover:text-rose-600 transition ml-0.5"
                                  title="Remove option"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </span>
                            ))
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* CARD 3: PRODUCT HIGHLIGHTS & DESCRIPTION */}
            <div id="sec-desc" className="scroll-mt-24 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-[#F0F9FF] text-[#0284C7] flex items-center justify-center">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-[#1E293B]">Description &amp; Highlights</h2>
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-[#0284C7] bg-[#F0F9FF] px-2.5 py-0.5 rounded-full">
                  Step 2
                </span>
              </div>

              {/* Key Highlights Bullet Points */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Label className="text-xs font-bold text-[#1E293B]">Key Highlights (Bullet Points)</Label>
                    <FieldInfo text="3 to 5 concise points highlighting main selling propositions, displayed prominently beside product images." />
                  </div>
                  <span className="text-[11px] text-slate-400 font-medium">{highlights.length} bullet(s)</span>
                </div>

                {/* Highlight entry bar */}
                <div className="flex gap-2">
                  <Input
                    type="text"
                    value={highlightInput}
                    onChange={(e) => setHighlightInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        handleAddHighlight()
                      }
                    }}
                    placeholder="Type a key feature and click Add..."
                    className="h-9 text-xs bg-white border-[#E2E8F0] rounded-xl"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleAddHighlight}
                    className="h-9 px-3.5 bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-semibold rounded-xl shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" /> Add
                  </Button>
                </div>

                {/* Highlights List */}
                <div className="space-y-1.5 pt-1">
                  {highlights.map((h, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between gap-2 p-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-xs text-[#1E293B]"
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#0284C7] shrink-0" />
                        <span className="truncate">{h}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveHighlight(i)}
                        className="text-slate-400 hover:text-red-600 transition p-1"
                        title="Remove highlight"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Detailed Description */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Label className="text-xs font-bold text-[#1E293B]">Detailed Description *</Label>
                    <FieldInfo text="Comprehensive information covering specifications, compatibility, instructions, and marketing infographic posters." />
                  </div>
                </div>

                <RichDescriptionEditor
                  value={description}
                  onChange={setDescription}
                  productName={name}
                  placeholder="Enter detailed description, bullet points, specifications, and upload or insert promotional infographic banners..."
                />
              </div>

              {/* What's In The Box */}
              <div className="space-y-1.5">
                <div className="flex items-center">
                  <Label className="text-xs font-bold text-[#1E293B]">What&apos;s in the Box?</Label>
                  <FieldInfo text="Enumerate all included components and accessories so buyers know exactly what to expect." />
                </div>
                <Input
                  type="text"
                  value={whatsInTheBox}
                  onChange={(e) => setWhatsInTheBox(e.target.value)}
                  placeholder="e.g. 1 x Headphones, 1 x Charging Cable, 1 x Audio Jack, 1 x Warranty Card"
                  className="h-10 text-xs sm:text-sm bg-white border-[#E2E8F0] rounded-xl"
                />
              </div>
            </div>

            {/* CARD 3: SHIPPING, DIMENSIONS & WARRANTY */}
            <div id="sec-shipping" className="scroll-mt-24 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-[#F0F9FF] text-[#0284C7] flex items-center justify-center">
                    <Truck className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-[#1E293B]">Shipping &amp; Warranty</h2>
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-[#0284C7] bg-[#F0F9FF] px-2.5 py-0.5 rounded-full">
                  Step 3
                </span>
              </div>

              {/* Weight & Dimensions Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                {/* Weight */}
                <div className="space-y-1.5">
                  <div className="flex items-center">
                    <Label className="text-xs font-bold text-[#1E293B]">Weight (kg)</Label>
                    <FieldInfo text="Package weight including protective wrapping, used to compute volumetric shipping charges." />
                  </div>
                  <Input
                    type="number"
                    step="0.01"
                    value={packageWeight}
                    onChange={(e) => setPackageWeight(e.target.value)}
                    placeholder="0.25"
                    className="h-10 text-xs sm:text-sm bg-white border-[#E2E8F0] rounded-xl"
                  />
                </div>

                {/* Length */}
                <div className="space-y-1.5">
                  <div className="flex items-center">
                    <Label className="text-xs font-bold text-[#1E293B]">Length (cm)</Label>
                    <FieldInfo text="Outer parcel box length." />
                  </div>
                  <Input
                    type="number"
                    value={dimLength}
                    onChange={(e) => setDimLength(e.target.value)}
                    placeholder="15"
                    className="h-10 text-xs sm:text-sm bg-white border-[#E2E8F0] rounded-xl"
                  />
                </div>

                {/* Width */}
                <div className="space-y-1.5">
                  <div className="flex items-center">
                    <Label className="text-xs font-bold text-[#1E293B]">Width (cm)</Label>
                    <FieldInfo text="Outer parcel box width." />
                  </div>
                  <Input
                    type="number"
                    value={dimWidth}
                    onChange={(e) => setDimWidth(e.target.value)}
                    placeholder="10"
                    className="h-10 text-xs sm:text-sm bg-white border-[#E2E8F0] rounded-xl"
                  />
                </div>

                {/* Height */}
                <div className="space-y-1.5">
                  <div className="flex items-center">
                    <Label className="text-xs font-bold text-[#1E293B]">Height (cm)</Label>
                    <FieldInfo text="Outer parcel box height." />
                  </div>
                  <Input
                    type="number"
                    value={dimHeight}
                    onChange={(e) => setDimHeight(e.target.value)}
                    placeholder="5"
                    className="h-10 text-xs sm:text-sm bg-white border-[#E2E8F0] rounded-xl"
                  />
                </div>
              </div>

              {/* Warranty & Return row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                {/* Warranty Type */}
                <div className="space-y-1.5">
                  <div className="flex items-center">
                    <Label className="text-xs font-bold text-[#1E293B]">Warranty Type</Label>
                    <FieldInfo text="Choose whether warranty is serviced directly by seller or official brand service centers." />
                  </div>
                  <Select value={warrantyType} onValueChange={setWarrantyType}>
                    <SelectTrigger className="h-10 text-xs sm:text-sm bg-white border-sky-200 rounded-xl">
                      <SelectValue placeholder="Select Warranty" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Local Seller Warranty" className="text-xs">Local Seller Warranty</SelectItem>
                      <SelectItem value="Brand Official Warranty" className="text-xs">Brand Official Warranty</SelectItem>
                      <SelectItem value="International Manufacturer Warranty" className="text-xs">International Manufacturer</SelectItem>
                      <SelectItem value="No Warranty" className="text-xs">No Warranty</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Warranty Period */}
                <div className="space-y-1.5">
                  <div className="flex items-center">
                    <Label className="text-xs font-bold text-[#1E293B]">Warranty Period</Label>
                    <FieldInfo text="Valid duration of warranty service." />
                  </div>
                  <Select value={warrantyPeriod} onValueChange={setWarrantyPeriod}>
                    <SelectTrigger className="h-10 text-xs sm:text-sm bg-white border-sky-200 rounded-xl">
                      <SelectValue placeholder="Select Period" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="7 Days" className="text-xs">7 Days</SelectItem>
                      <SelectItem value="1 Month" className="text-xs">1 Month</SelectItem>
                      <SelectItem value="6 Months" className="text-xs">6 Months</SelectItem>
                      <SelectItem value="1 Year" className="text-xs">1 Year</SelectItem>
                      <SelectItem value="2 Years" className="text-xs">2 Years</SelectItem>
                      <SelectItem value="Lifetime" className="text-xs">Lifetime</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Return Policy */}
              <div className="space-y-1.5">
                <div className="flex items-center">
                  <Label className="text-xs font-bold text-[#1E293B]">Return Policy</Label>
                  <FieldInfo text="Return guarantee terms for customer change of mind or transit damage." />
                </div>
                <Input
                  type="text"
                  value={returnPolicy}
                  onChange={(e) => setReturnPolicy(e.target.value)}
                  placeholder="e.g. 14 days easy return for undamaged goods"
                  className="h-10 text-xs sm:text-sm bg-white border-[#E2E8F0] rounded-xl"
                />
              </div>
            </div>
          </div>

            {/* ===================================================================== */}
            {/* SECONDARY COLUMN (5 OF 12 COLS): PRICING, MEDIA, MERCHANDISING        */}
            {/* ===================================================================== */}
            <div className="xl:col-span-5 space-y-6">

              {/* CARD 4: PRICING & INVENTORY */}
              <div id="sec-price" className="scroll-mt-24 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-[#F0F9FF] text-[#0284C7] flex items-center justify-center">
                    <DollarSign className="h-4 w-4" />
                  </div>
                  <h2 className="text-sm font-bold text-[#1E293B]">Price &amp; Stock</h2>
                </div>
                {discountPercent > 0 && (
                  <span className="text-[11px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                    -{discountPercent}% OFF
                  </span>
                )}
              </div>

              {/* Regular Price */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Label className="text-xs font-bold text-[#1E293B]">Sales Price (৳) *</Label>
                    <FieldInfo text="The actual final selling price charged to buyers on the website." />
                  </div>
                  {!canEditPrice && !isReadOnly && (
                    <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <Lock className="h-2.5 w-2.5" /> Locked
                    </span>
                  )}
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">
                    ৳
                  </span>
                  <Input
                    type="number"
                    step="0.01"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    disabled={!canEditPrice}
                    placeholder="1250"
                    className="pl-7 h-10 text-xs sm:text-sm bg-white border-[#E2E8F0] focus-visible:ring-[#0284C7] rounded-xl font-bold disabled:bg-slate-100 disabled:text-slate-500"
                    required
                  />
                </div>
              </div>

              {/* Purchase Value (Protected by product.field.purchasePrice right) */}
              {hasRight(user?.effectiveRights, 'product.field.purchasePrice', user?.role) ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Label className="text-xs font-bold text-[#1E293B]">Purchase Value / Cost Price (৳)</Label>
                    <FieldInfo text="Wholesale procurement or manufacturing cost paid for this product. Used to calculate gross profit." />
                  </div>
                  <span className="text-[10px] text-slate-400 font-semibold">Cost of Goods</span>
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">
                    ৳
                  </span>
                  <Input
                    type="number"
                    step="0.01"
                    value={purchasePrice}
                    onChange={(e) => setPurchasePrice(e.target.value)}
                    disabled={!canEditPurchasePrice}
                    placeholder="850"
                    className="pl-7 h-10 text-xs sm:text-sm bg-white border-[#E2E8F0] rounded-xl text-slate-700 disabled:bg-slate-100"
                  />
                </div>
              </div>
              ) : (
                <div className="p-3 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-[11px] text-slate-500 flex items-center gap-2">
                  <Lock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span>Purchase Value &amp; Gross Profit fields are restricted (requires <code className="font-mono">product.field.purchasePrice</code> right).</span>
                </div>
              )}

              {/* Real-time Gross Profit & Margin Card */}
              {profitStats && hasRight(user?.effectiveRights, 'product.field.purchasePrice', user?.role) && (
                <div
                  className={`p-3.5 rounded-xl border transition-all ${
                    profitStats.isLoss
                      ? 'bg-rose-50/70 border-rose-200'
                      : profitStats.isBreakEven
                      ? 'bg-amber-50/70 border-amber-200'
                      : 'bg-emerald-50/70 border-emerald-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      {profitStats.isLoss ? (
                        <TrendingDown className="h-4 w-4 text-rose-600" />
                      ) : (
                        <TrendingUp className="h-4 w-4 text-emerald-600" />
                      )}
                      Gross Profit Calculation
                    </span>
                    <span
                      className={`text-[11px] font-black px-2 py-0.5 rounded-full border ${
                        profitStats.isLoss
                          ? 'bg-rose-100 text-rose-800 border-rose-200'
                          : profitStats.isBreakEven
                          ? 'bg-amber-100 text-amber-800 border-amber-200'
                          : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                      }`}
                    >
                      {profitStats.isLoss ? '⚠️ Sale at a Loss' : profitStats.isBreakEven ? '⚖️ Break-even' : '✅ Profitable'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 mt-2.5 pt-2 border-t border-slate-200/60">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">Gross Profit</span>
                      <span
                        className={`text-base font-extrabold ${
                          profitStats.isLoss
                            ? 'text-rose-600'
                            : profitStats.isBreakEven
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                        }`}
                      >
                        {profitStats.grossProfit > 0 ? '+' : ''}৳{profitStats.grossProfit.toFixed(2)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">Gross Margin</span>
                      <span
                        className={`text-base font-extrabold ${
                          profitStats.isLoss
                            ? 'text-rose-600'
                            : profitStats.isBreakEven
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                        }`}
                      >
                        {profitStats.margin.toFixed(1)}%
                      </span>
                      <span className="text-[10px] text-slate-500 ml-1">({profitStats.markup.toFixed(1)}% markup)</span>
                    </div>
                  </div>

                  {profitStats.isLoss && !allowLossSale && (
                    <div className="mt-2.5 p-2 rounded-lg bg-rose-100/80 border border-rose-200 text-[11px] text-rose-900 flex items-start gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 text-rose-600 shrink-0 mt-0.5" />
                      <span>
                        <strong>Sales Value is less than Purchase Value:</strong> You cannot save this product unless you raise the Sales Price or toggle on <em>"Allow Sale Below Purchase Value"</em> below.
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Product-specific Affiliate Profit Share (%) */}
              {hasRight(user?.effectiveRights, 'product.field.purchasePrice', user?.role) && (
                <div className="p-3.5 rounded-xl border border-sky-200/80 bg-sky-50/40 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1">
                      <Label className="text-xs font-bold text-[#1E293B]">
                        Affiliate Profit Share (%)
                      </Label>
                      <FieldInfo text="Percentage of net profit (Selling Price - Purchase Value) shared with the affiliate member for this product. Set 0 for no commission." />
                    </div>
                    {profitStats && profitStats.grossProfit > 0 && (parseFloat(affiliateProfitPercent) || 0) > 0 && (
                      <span className="text-[11px] font-bold text-sky-700 bg-white px-2 py-0.5 rounded-full border border-sky-200">
                        ৳{((profitStats.grossProfit * Math.min(100, Math.max(0, parseFloat(affiliateProfitPercent) || 0))) / 100).toFixed(2)} / unit
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={affiliateProfitPercent}
                      onChange={(e) => setAffiliateProfitPercent(e.target.value)}
                      disabled={!canEditPurchasePrice}
                      placeholder="e.g. 20"
                      className="h-9 text-xs bg-white w-36 font-bold"
                    />
                    <span className="text-[11px] text-slate-500">
                      % of profit ({profitStats && profitStats.grossProfit > 0 ? `৳${profitStats.grossProfit.toFixed(2)}` : '৳0.00'})
                    </span>
                  </div>
                </div>
              )}

              {/* Product Level Parameter: Allow Sale Below Purchase Value */}
              {hasRight(user?.effectiveRights, 'product.field.purchasePrice', user?.role) && (
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5 pr-2">
                    <Label className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                      Allow Sale Below Purchase Value
                    </Label>
                    <p className="text-[11px] text-slate-500 leading-tight">
                      Permit selling this product at a clearance or liquidation discount where Sales Price is lower than Purchase Cost.
                    </p>
                  </div>
                  <Switch checked={allowLossSale} onCheckedChange={setAllowLossSale} disabled={!canEditPurchasePrice} />
                </div>
                {allowLossSale && (
                  <div className="text-[11px] font-semibold text-amber-800 bg-amber-50 px-2 py-1 rounded border border-amber-200 flex items-center gap-1">
                    <span>⚠️ Loss/Clearance sale parameter enabled for this product.</span>
                  </div>
                )}
              </div>
              )}

              {/* Compare Price */}
              <div className="space-y-1.5">
                <div className="flex items-center">
                  <Label className="text-xs font-bold text-[#1E293B]">Original / Strike Price (৳)</Label>
                  <FieldInfo text="Original retail price displayed with a strikethrough to showcase a bargain." />
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">
                    ৳
                  </span>
                  <Input
                    type="number"
                    step="0.01"
                    value={comparePrice}
                    onChange={(e) => setComparePrice(e.target.value)}
                    disabled={!canEditPrice}
                    placeholder="1750"
                    className="pl-7 h-10 text-xs sm:text-sm bg-white border-[#E2E8F0] rounded-xl text-slate-600 disabled:bg-slate-100"
                  />
                </div>
              </div>

              {/* Stock Quantity */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Label className="text-xs font-bold text-[#1E293B]">Available Stock Units *</Label>
                    <FieldInfo text="Total inventory quantity available for purchase in your warehouse." />
                  </div>
                  {!canEditStock && !isReadOnly && (
                    <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <Lock className="h-2.5 w-2.5" /> Locked
                    </span>
                  )}
                </div>
                <Input
                  type="number"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  disabled={!canEditStock}
                  placeholder="50"
                  className="h-10 text-xs sm:text-sm bg-white border-[#E2E8F0] rounded-xl disabled:bg-slate-100"
                  required
                />
              </div>

              {/* SKU */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Label className="text-xs font-bold text-[#1E293B]">SKU Code</Label>
                    <FieldInfo text="Stock Keeping Unit used for warehouse scanning, order fulfillment, and barcodes." />
                  </div>
                  {canEditStock && (
                    <button
                      type="button"
                      onClick={() => setSku(`SKU-${Math.floor(100000 + Math.random() * 900000)}`)}
                      className="text-[11px] font-bold text-[#0284C7] hover:underline flex items-center gap-0.5"
                    >
                      <RefreshCw className="h-2.5 w-2.5" /> Auto
                    </button>
                  )}
                </div>
                <Input
                  type="text"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  disabled={!canEditStock}
                  placeholder="SKU-123456"
                  className="h-10 text-xs sm:text-sm font-mono bg-white border-[#E2E8F0] rounded-xl disabled:bg-slate-100"
                />
              </div>

              {/* Listing Status */}
              <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-between">
                <div className="flex items-center">
                  <Label className="text-xs font-bold text-[#1E293B]">Publish to Store</Label>
                  <FieldInfo text="When inactive, this product is saved as a hidden draft invisible to customers." />
                </div>
                <Switch
                  checked={status === 'ACTIVE'}
                  disabled={!canEditStatus}
                  onCheckedChange={(checked) => setStatus(checked ? 'ACTIVE' : 'INACTIVE')}
                />
              </div>
            </div>

            {/* CARD 5: MEDIA & GALLERY */}
            <div id="sec-gallery" className="scroll-mt-24 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-[#F0F9FF] text-[#0284C7] flex items-center justify-center">
                    <ImageIcon className="h-4 w-4" />
                  </div>
                  <h2 className="text-sm font-bold text-[#1E293B]">Product Gallery</h2>
                </div>
                <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                  {images.length} Image(s)
                </span>
              </div>

              {/* Cover image preview if exists */}
              {images.length > 0 ? (
                <div className="space-y-3">
                  <div className="relative aspect-square w-full rounded-xl overflow-hidden border border-[#E2E8F0] bg-slate-100 group">
                    <img
                      src={images[0]}
                      alt="Primary cover"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2 left-2 bg-[#0284C7] text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-xs">
                      COVER PHOTO
                    </div>
                  </div>

                  {/* Thumbnail gallery */}
                  <div className="grid grid-cols-4 gap-2">
                    {images.map((img, idx) => (
                      <div
                        key={idx}
                        className={`relative aspect-square rounded-lg overflow-hidden border-2 transition group ${
                          idx === 0 ? 'border-[#0284C7]' : 'border-[#E2E8F0] hover:border-sky-300'
                        }`}
                      >
                        <img src={img} alt={`Thumb ${idx}`} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1">
                          {idx !== 0 && (
                            <button
                              type="button"
                              onClick={() => handleSetPrimaryImage(idx)}
                              className="p-1 rounded bg-white text-[#0284C7] hover:bg-sky-50 shadow-xs"
                              title="Set as Cover"
                            >
                              <Check className="h-3 w-3" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(idx)}
                            className="p-1 rounded bg-white text-red-600 hover:bg-red-50 shadow-xs"
                            title="Delete Image"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="aspect-[4/3] rounded-xl border-2 border-dashed border-[#E2E8F0] bg-[#F8FAFC] flex flex-col items-center justify-center text-center p-4">
                  <ImageIcon className="h-8 w-8 text-slate-300 mb-1.5" />
                  <p className="text-xs font-semibold text-slate-700">No images added</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Add photo URLs or upload from device</p>
                </div>
              )}

              {/* Add image URL bar */}
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center">
                  <Label className="text-xs font-bold text-[#1E293B]">Add Image by URL</Label>
                  <FieldInfo text="Direct web image links from CDN, Imgur, or cloud storage." />
                </div>
                <div className="flex gap-2">
                  <Input
                    type="url"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        handleAddImageUrl()
                      }
                    }}
                    placeholder="https://example.com/image.jpg"
                    className="h-9 text-xs bg-white border-[#E2E8F0] rounded-xl"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleAddImageUrl}
                    className="h-9 px-3 bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-semibold rounded-xl shrink-0"
                  >
                    Add
                  </Button>
                </div>
              </div>

              {/* Upload & Demo helpers */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  multiple
                  accept="image/*"
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setMediaPickerOpen(true)}
                  className="flex-1 h-8 text-xs border-sky-300 text-sky-700 bg-sky-50/70 hover:bg-sky-100 font-semibold"
                >
                  <ImageIcon className="h-3.5 w-3.5 mr-1 text-sky-600" /> Media Library
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingImages}
                  className="flex-1 h-8 text-xs border-[#E2E8F0] text-slate-700 hover:bg-slate-50"
                >
                  <Upload className="h-3.5 w-3.5 mr-1" /> Upload
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleAddRandomImages}
                  className="h-8 text-xs text-[#0284C7] hover:bg-sky-50"
                >
                  <Sparkles className="h-3.5 w-3.5 mr-1" /> Demo
                </Button>
              </div>

              {/* Video URL */}
              <div className="space-y-1.5 pt-2 border-t border-[#E2E8F0]">
                <div className="flex items-center">
                  <Label className="text-xs font-bold text-[#1E293B]">Product Video URL</Label>
                  <FieldInfo text="YouTube or streaming link to demonstrate the product in action." />
                </div>
                <Input
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=..."
                  className="h-9 text-xs bg-white border-[#E2E8F0] rounded-xl"
                />
              </div>
            </div>

            {/* CARD 6: MERCHANDISING & BADGES */}
            <div id="sec-promotions" className="scroll-mt-24 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-[#E2E8F0]">
                <div className="w-8 h-8 rounded-lg bg-[#F0F9FF] text-[#0284C7] flex items-center justify-center">
                  <Tag className="h-4 w-4" />
                </div>
                <h2 className="text-sm font-bold text-[#1E293B]">Promotions &amp; Badges</h2>
              </div>

              {/* Flash Sale Toggle with Dynamic Offer Validation */}
              {(() => {
                const parsedP = parseFloat(price) || 0
                const parsedC = comparePrice ? parseFloat(comparePrice) : 0
                const hasDiscountDeal = parsedC > parsedP && parsedP > 0
                return (
                  <div className={`p-3 border rounded-xl transition ${
                    isFlashSale && !hasDiscountDeal
                      ? 'bg-amber-50/80 border-amber-300'
                      : 'bg-amber-50/50 border-amber-200'
                  }`}>
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center">
                          <Label className="text-xs font-bold text-amber-950">Flash Sale Deal Offer</Label>
                          <FieldInfo text="Feature this product in the homepage Flash Sale section with a live timer. Requires an active discount offer (Compare Price higher than Selling Price)." />
                        </div>
                        <span className="text-[11px] text-amber-800 font-medium">
                          {hasDiscountDeal
                            ? `Active promotional deal: -${Math.round(((parsedC - parsedP) / parsedC) * 100)}% discount`
                            : 'Requires a regular/compare price higher than selling price'}
                        </span>
                      </div>
                      <Switch
                        checked={isFlashSale}
                        onCheckedChange={(checked) => {
                          if (checked && !hasDiscountDeal) {
                            toast.info('To show a FLASH badge, set a Regular/Compare Price higher than Selling Price in Section 3.')
                          }
                          setIsFlashSale(checked)
                        }}
                      />
                    </div>
                    {isFlashSale && !hasDiscountDeal && (
                      <p className="mt-2 text-[11px] text-amber-900 bg-amber-100/90 px-2.5 py-1 rounded-md">
                        ℹ️ Flash Sale is enabled, but no discount offer is set (Regular Price must be &gt; ৳{price || '0'}). The FLASH badge will dynamically appear once a discount offer is configured.
                      </p>
                    )}
                  </div>
                )
              })()}

              {/* Featured Products Toggle */}
              <div className="flex items-center justify-between p-3 bg-sky-50/60 border border-sky-200 rounded-xl">
                <div>
                  <div className="flex items-center">
                    <Label className="text-xs font-bold text-sky-950">Featured Collection</Label>
                    <FieldInfo text="Handpicked highlight showcased in the curated Featured Products block." />
                  </div>
                  <span className="text-[11px] text-sky-800 font-medium">Curated editor recommendation</span>
                </div>
                <Switch checked={isFeatured} onCheckedChange={setIsFeatured} />
              </div>
            </div>

            {/* Bottom Actions Sticky for Mobile / Tablet */}
            {!isReadOnly && (
              <div className="pt-2">
                <Button
                  type="submit"
                  disabled={saving}
                  className="w-full h-11 bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold rounded-xl text-xs sm:text-sm shadow-md transition"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> Saving Product...
                    </>
                  ) : (
                    <>
                      <Check className="h-4 w-4 mr-1.5" />
                      {product?.id ? 'Save Changes' : 'Publish Product to Store'}
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        </div>
          </fieldset>
      </form>
    </div>

      {/* QUICK CATEGORY CREATION MODAL */}
      <Dialog open={quickCatOpen} onOpenChange={setQuickCatOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-[#1E293B]">Add New Category</DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Create a new department category instantly without leaving the product form.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-[#1E293B]">Category Name *</Label>
              <Input
                type="text"
                value={quickCatName}
                onChange={(e) => setQuickCatName(e.target.value)}
                placeholder="e.g. Smart Watches, Kitchen Gadgets"
                className="h-10 text-xs sm:text-sm"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setQuickCatOpen(false)}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleCreateCategory}
              disabled={quickCatLoading || !quickCatName.trim()}
              className="text-xs bg-[#0284C7] hover:bg-[#0369A1] text-white font-semibold"
            >
              {quickCatLoading ? 'Creating...' : 'Create Category'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MEDIA LIBRARY PICKER MODAL */}
      <MediaPickerModal
        open={mediaPickerOpen}
        onClose={() => setMediaPickerOpen(false)}
        onAttach={(selectedUrls) => {
          setImages((prev) => [...prev, ...selectedUrls])
          toast.success(`Attached ${selectedUrls.length} image(s) to product gallery!`)
        }}
        multiple
      />
    </div>
  )
}

