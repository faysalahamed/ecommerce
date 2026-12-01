// ==========================================
// Flexible Bundle / Custom Package Builder Types
// Inspired by Grameenphone Flexiplan UI/UX
// ==========================================

export interface BundleVariantOption {
  key: string              // e.g. '3ml', '6ml', '9ml'
  label: string            // e.g. '3ml Pocket', '6ml Standard', '9ml Royal'
  unitValue: number        // e.g. 3, 6, 9
  priceMultiplier?: number // Multiplier applied to base product price (default 1.0)
  fixedPrice?: number      // Explicit price override if applicable
  badge?: string           // e.g. 'Popular', 'Best Value'
  isDefault?: boolean      // Whether initially selected
}

export interface BundleDiscountTier {
  minItems: number         // Minimum bottle count required for this tier (e.g. 3)
  discountPercent: number  // Discount percentage (e.g. 5, 10, 15)
  tierName: string         // e.g. 'Starter Trio', 'Connoisseur Pack', 'Master Collector'
  badge?: string           // e.g. '5% OFF', '10% OFF'
  perksNotice?: string     // e.g. '+ Free Gift Box'
}

export interface BundleConfig {
  id: string
  slug: string
  title: string
  subtitle?: string | null
  bannerImage?: string | null
  isActive: boolean

  unitName: string              // 'ml', 'g', 'pcs'
  unitSingular: string          // 'Bottle', 'Pack', 'Jar'
  unitPlural: string            // 'Bottles', 'Packs', 'Jars'

  variants: BundleVariantOption[]
  minItems: number              // e.g. 3
  maxItems?: number | null      // e.g. 12
  minOrderAmount?: number | null

  tiers: BundleDiscountTier[]

  productSelectionMode: 'CATEGORY' | 'MANUAL'
  categorySlug?: string | null
  productIds?: string[] | null

  createdAt: string | Date
  updatedAt: string | Date
}

// Sub-item selected by the customer within a package
export interface BundleSubItem {
  productId: string
  name: string
  slug: string
  image: string
  variantKey: string            // e.g. '3ml'
  variantLabel: string          // e.g. '3ml'
  unitValue: number             // e.g. 3
  quantity: number              // e.g. 2
  unitPrice: number             // Price per unit bottle (e.g. 150)
  subtotal: number              // unitPrice * quantity
}

// Complete package snapshot saved in CartItem & OrderItem
export interface BundlePackageSnapshot {
  bundleConfigId: string
  bundleSlug: string
  packageName: string           // e.g. 'Custom Attar Package (4 Bottles • 18ml)'
  totalItems: number            // Total bottle count
  totalVolume: number           // Total volume e.g. 18 (ml)
  unitName: string              // 'ml'
  items: BundleSubItem[]        // Sub-list of all chosen items
  originalSubtotal: number      // Price before tier discount
  discountPercent: number       // Applied tier discount %
  discountAmount: number        // Discount amount in BDT
  finalPrice: number            // Final payable price
}

// Real-time calculation state for Flexiplan UI
export interface FlexiCalculationState {
  totalItems: number
  totalVolume: number
  subtotal: number
  activeTier: BundleDiscountTier | null
  nextTier: BundleDiscountTier | null
  itemsNeededForNextTier: number
  tierProgressPercent: number   // 0 - 100% for the animated visual bar
  discountAmount: number
  finalPrice: number
  isValid: boolean
  validationMessage: string | null
}
