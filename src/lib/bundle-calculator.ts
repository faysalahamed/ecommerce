import {
  BundleConfig,
  BundleDiscountTier,
  BundleSubItem,
  BundleVariantOption,
  FlexiCalculationState,
} from '@/types/bundle'

/**
 * Calculates real-time bundle metrics, discounts, and tier progress.
 */
export function calculateFlexiState(
  items: BundleSubItem[],
  config: BundleConfig
): FlexiCalculationState {
  const totalItems = items.reduce((acc, cur) => acc + (cur.quantity || 0), 0)
  const totalVolume = items.reduce(
    (acc, cur) => acc + (cur.quantity || 0) * (cur.unitValue || 0),
    0
  )
  const subtotal = items.reduce(
    (acc, cur) => acc + (cur.quantity || 0) * (cur.unitPrice || 0),
    0
  )

  // Sort tiers ascending by minItems
  const sortedTiers = [...(config.tiers || [])].sort((a, b) => a.minItems - b.minItems)

  // Find active tier (highest tier where minItems <= totalItems)
  let activeTier: BundleDiscountTier | null = null
  for (const tier of sortedTiers) {
    if (totalItems >= tier.minItems) {
      activeTier = tier
    }
  }

  // Find next tier (first tier where minItems > totalItems)
  const nextTier = sortedTiers.find((t) => t.minItems > totalItems) || null

  const itemsNeededForNextTier = nextTier ? Math.max(0, nextTier.minItems - totalItems) : 0

  // Calculate progress percent to next tier
  let tierProgressPercent = 0
  if (sortedTiers.length > 0) {
    const minPossible = sortedTiers[0].minItems
    const maxPossible = sortedTiers[sortedTiers.length - 1].minItems

    if (!activeTier) {
      // Progress from 0 to first tier
      tierProgressPercent = Math.min(100, Math.round((totalItems / minPossible) * 100))
    } else if (nextTier) {
      // Progress between activeTier and nextTier
      const base = activeTier.minItems
      const target = nextTier.minItems
      const currentSpan = totalItems - base
      const totalSpan = target - base
      tierProgressPercent = Math.min(100, Math.round((currentSpan / totalSpan) * 100))
    } else {
      // Top tier achieved
      tierProgressPercent = 100
    }
  }

  // Calculate discount and final payable
  const discountPercent = activeTier ? activeTier.discountPercent : 0
  const discountAmount = Math.round((subtotal * discountPercent) / 100)
  const finalPrice = Math.max(0, subtotal - discountAmount)

  // Validation
  let isValid = true
  let validationMessage: string | null = null

  if (totalItems < config.minItems) {
    isValid = false
    const diff = config.minItems - totalItems
    validationMessage = `Select at least ${config.minItems} ${
      config.minItems === 1 ? config.unitSingular : config.unitPlural
    } (${diff} more needed)`
  } else if (config.maxItems && totalItems > config.maxItems) {
    isValid = false
    validationMessage = `Maximum ${config.maxItems} ${config.unitPlural} allowed per box`
  } else if (config.minOrderAmount && subtotal < config.minOrderAmount) {
    isValid = false
    validationMessage = `Minimum order amount of ৳${config.minOrderAmount} required`
  }

  return {
    totalItems,
    totalVolume,
    subtotal,
    activeTier,
    nextTier,
    itemsNeededForNextTier,
    tierProgressPercent,
    discountAmount,
    finalPrice,
    isValid,
    validationMessage,
  }
}

/**
 * Calculates variant unit price based on base product price and variant rules.
 */
export function getVariantUnitPrice(
  basePrice: number,
  variant: BundleVariantOption
): number {
  if (typeof variant.fixedPrice === 'number' && variant.fixedPrice > 0) {
    return Math.round(variant.fixedPrice)
  }
  const multiplier = variant.priceMultiplier ?? 1.0
  return Math.round(basePrice * multiplier)
}
