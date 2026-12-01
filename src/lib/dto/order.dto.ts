import { z } from 'zod'

// ==========================================
// Order Input Validation Schemas (Request DTOs)
// ==========================================

export const CreateOrderItemSchema = z.object({
  productId: z.string().optional().nullable(),
  quantity: z.coerce.number().int().positive('Quantity must be at least 1'),
  isBundle: z.boolean().optional(),
  bundleConfigId: z.string().optional().nullable(),
  bundleName: z.string().optional().nullable(),
  bundlePrice: z.coerce.number().optional().nullable(),
  bundleOriginalPrice: z.coerce.number().optional().nullable(),
  bundleDiscountPercent: z.coerce.number().optional().nullable(),
  bundleItems: z.any().optional().nullable(),
})

export const CreateOrderSchema = z.object({
  items: z.array(CreateOrderItemSchema).min(1, 'Order must contain at least one item'),
  recipientName: z.string().min(2, 'Recipient name is required'),
  phone: z.string().min(8, 'Valid phone number is required'),
  address: z.string().min(5, 'Delivery address is required'),
  paymentMethod: z.enum(['COD', 'BKASH', 'NAGAD', 'CARD']).default('COD'),
  deliveryChannel: z.enum(['HOME_DELIVERY', 'DELIVERY_HUB']).default('HOME_DELIVERY'),
  deliveryLocation: z.string().optional(),
  deliveryHubName: z.string().optional(),
  shipping: z.coerce.number().min(0).optional(),
  couponCode: z.string().max(50).optional().nullable(),
  discount: z.coerce.number().min(0).optional().default(0),
  affiliateCode: z.string().max(50).optional().nullable(),
})

export type CreateOrderInput = z.infer<typeof CreateOrderSchema>

export const UpdateOrderSchema = z.object({
  orderId: z.string().min(1, 'Order ID is required'),
  status: z.enum(['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED']).optional(),
  paymentStatus: z.enum(['UNPAID', 'PAID', 'FAILED', 'REFUNDED']).optional(),
  deliveryChannel: z.enum(['HOME_DELIVERY', 'DELIVERY_HUB']).optional(),
  deliveryLocation: z.string().optional(),
  deliveryHubName: z.string().optional(),
  shipping: z.coerce.number().min(0).optional(),
  address: z.string().optional(),
  cancelReason: z.string().optional(),
  refundStatus: z.enum(['NONE', 'REQUESTED', 'APPROVED', 'REJECTED', 'REFUNDED']).optional(),
})

export type UpdateOrderInput = z.infer<typeof UpdateOrderSchema>

// ==========================================
// Order Output Projections (Response DTOs)
// ==========================================

export interface OrderItemDTO {
  id: string
  productId?: string | null
  name: string
  price: number
  quantity: number
  image: string
  isBundle?: boolean
  bundleConfigId?: string | null
  bundleDiscountPercent?: number | null
  bundleDiscountAmount?: number | null
  bundleItems?: any[] | null
}

export interface OrderUserSummaryDTO {
  name: string
  email?: string | null
  phone?: string | null
  address?: string | null
}

export interface OrderDTO {
  id: string
  orderNumber: string
  subtotal: number
  shipping: number
  discount?: number
  couponCode?: string | null
  affiliateId?: string | null
  affiliateCommission?: number | null
  total: number
  status: 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED'
  paymentStatus: 'UNPAID' | 'PAID' | 'FAILED' | 'REFUNDED'
  paymentMethod: string
  paymentRef?: string | null
  recipientName: string
  phone: string
  address: string
  deliveryChannel?: string
  deliveryLocation?: string
  deliveryHubName?: string
  cancelReason?: string | null
  refundStatus?: string | null
  createdAt: string
  items?: OrderItemDTO[]
  user?: OrderUserSummaryDTO
}

export function toOrderDTO(raw: any): OrderDTO {
  // Infer or parse delivery channel / hub from address metadata if stored there
  let deliveryChannel = raw.deliveryChannel || 'HOME_DELIVERY'
  let deliveryLocation = raw.deliveryLocation || ''
  let deliveryHubName = raw.deliveryHubName || ''

  if (!raw.deliveryChannel && typeof raw.address === 'string') {
    if (raw.address.includes('[Channel: DELIVERY_HUB]')) {
      deliveryChannel = 'DELIVERY_HUB'
      const match = raw.address.match(/\[Hub:\s*([^\]]+)\]/)
      if (match) deliveryHubName = match[1].trim()
    } else if (raw.address.includes('[Channel: HOME_DELIVERY]')) {
      deliveryChannel = 'HOME_DELIVERY'
    }
    const locMatch = raw.address.match(/\[Area:\s*([^\]]+)\]/)
    if (locMatch) deliveryLocation = locMatch[1].trim()
  }

  return {
    id: raw.id,
    orderNumber: raw.orderNumber,
    subtotal: Number(raw.subtotal),
    shipping: Number(raw.shipping),
    discount: raw.discount !== undefined && raw.discount !== null ? Number(raw.discount) : 0,
    couponCode: raw.couponCode || null,
    affiliateId: raw.affiliateId || null,
    affiliateCommission: raw.affiliateCommission !== undefined && raw.affiliateCommission !== null ? Number(raw.affiliateCommission) : null,
    total: Number(raw.total),
    status: raw.status,
    paymentStatus: raw.paymentStatus,
    paymentMethod: raw.paymentMethod,
    paymentRef: raw.paymentRef || null,
    recipientName: raw.recipientName,
    phone: raw.phone,
    address: raw.address,
    deliveryChannel,
    deliveryLocation: deliveryLocation || undefined,
    deliveryHubName: deliveryHubName || undefined,
    cancelReason: raw.cancelReason || null,
    refundStatus: raw.refundStatus || null,
    createdAt: new Date(raw.createdAt).toISOString(),
    items: raw.items?.map((it: any) => {
      let parsedBundleItems: any = null
      if (it.bundleItems) {
        try {
          parsedBundleItems = typeof it.bundleItems === 'string' ? JSON.parse(it.bundleItems) : it.bundleItems
        } catch {
          parsedBundleItems = null
        }
      }
      return {
        id: it.id,
        productId: it.productId,
        name: it.name,
        price: Number(it.price),
        quantity: Number(it.quantity),
        image: it.image || '',
        isBundle: Boolean(it.isBundle),
        bundleConfigId: it.bundleConfigId || null,
        bundleDiscountPercent: it.bundleDiscountPercent ? Number(it.bundleDiscountPercent) : null,
        bundleDiscountAmount: it.bundleDiscountAmount ? Number(it.bundleDiscountAmount) : null,
        bundleItems: parsedBundleItems,
      }
    }),
    user: raw.user
      ? {
          name: raw.user.name,
          email: raw.user.email || null,
          phone: raw.user.phone || null,
          address: raw.user.address || null,
        }
      : undefined,
  }
}
