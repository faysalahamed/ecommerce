import { BundleConfig, BundleVariantOption, BundleDiscountTier } from '@/types/bundle'

export const DEFAULT_ATTAR_VARIANTS: BundleVariantOption[] = [
  {
    key: '3ml',
    label: '3ml Pocket',
    unitValue: 3,
    priceMultiplier: 1.0,
    isDefault: true,
    badge: 'Popular',
  },
  {
    key: '6ml',
    label: '6ml Standard',
    unitValue: 6,
    priceMultiplier: 1.85,
    badge: 'Best Value',
  },
  {
    key: '9ml',
    label: '9ml Royal',
    unitValue: 9,
    priceMultiplier: 2.65,
    badge: 'Collector',
  },
]

export const DEFAULT_ATTAR_TIERS: BundleDiscountTier[] = [
  {
    minItems: 3,
    discountPercent: 5,
    tierName: 'Discovery Trio',
    badge: '5% OFF',
    perksNotice: 'Starter Pack',
  },
  {
    minItems: 5,
    discountPercent: 10,
    tierName: 'Connoisseur Set',
    badge: '10% OFF',
    perksNotice: '+ Free Premium Gift Box',
  },
  {
    minItems: 8,
    discountPercent: 15,
    tierName: 'Royal Collection',
    badge: '15% OFF',
    perksNotice: '+ Velvet Pouch & Free Delivery',
  },
]

export const DEFAULT_ATTAR_CONFIG: BundleConfig = {
  id: 'attar-flexiplan-default',
  slug: 'attar-flexiplan',
  title: 'Custom Attar Box Builder',
  subtitle: 'Craft your signature perfume oil collection with GP Flexiplan style choices and unlock up to 15% discount!',
  bannerImage: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=1200&q=80',
  isActive: true,
  unitName: 'ml',
  unitSingular: 'Bottle',
  unitPlural: 'Bottles',
  variants: DEFAULT_ATTAR_VARIANTS,
  minItems: 3,
  maxItems: 12,
  minOrderAmount: 0,
  tiers: DEFAULT_ATTAR_TIERS,
  productSelectionMode: 'CATEGORY',
  categorySlug: 'attar',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
}
