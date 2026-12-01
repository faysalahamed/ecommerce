import { BRAND } from '@/lib/brand'

export interface TopbarConfig {
  enabled: boolean
  promoText: string
  promoTextMobile: string
  contactPhone: string
  trackOrderText: string
  helpText: string
  saveMoreText?: string
  becomeSellerText?: string
  subBarFlashText: string
  subBarFreeDeliveryText: string
  showTrackOrder: boolean
  showHelp: boolean
  showContactPhone: boolean
  showSaveMore?: boolean
  showBecomeSeller?: boolean
  showFlashSaleBadge: boolean
  showFreeDeliveryBadge: boolean
}

export const DEFAULT_TOPBAR_CONFIG: TopbarConfig = {
  enabled: true,
  promoText: '',
  promoTextMobile: `🎉 Welcome to ${BRAND.name}`,
  contactPhone: BRAND.contactPhone,
  trackOrderText: 'Track My Order',
  helpText: 'Help & Customer Care',
  saveMoreText: 'SAVE MORE ON APP',
  becomeSellerText: 'BECOME A SELLER',
  subBarFlashText: '🔥 Flash Sale',
  subBarFreeDeliveryText: '🚚 Free Delivery Over ৳1,000',
  showTrackOrder: true,
  showHelp: true,
  showContactPhone: true,
  showSaveMore: true,
  showBecomeSeller: true,
  showFlashSaleBadge: true,
  showFreeDeliveryBadge: true,
}
