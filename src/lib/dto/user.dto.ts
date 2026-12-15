import { z } from 'zod'

// ==========================================
// User Input Validation Schemas (Request DTOs)
// ==========================================

export const LoginSchema = z.object({
  phoneOrEmail: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  password: z.string().min(1, 'Password is required'),
}).refine(
  (data) => Boolean(data.phoneOrEmail || data.phone || data.email),
  { message: 'Phone number or email is required', path: ['phoneOrEmail'] }
)

export type LoginInput = z.infer<typeof LoginSchema>

export const RegisterSchema = z.object({
  phone: z
    .string()
    .min(10, 'Valid phone number is required (at least 10 digits)')
    .max(20, 'Phone number too long'),
  name: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name cannot exceed 100 characters'),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    .max(100, 'Password cannot exceed 100 characters'),
  email: z
    .string()
    .email('Invalid email address')
    .optional()
    .or(z.literal(''))
    .nullable(),
  role: z
    .enum(['CUSTOMER', 'RETAILER', 'ADMIN'])
    .optional()
    .default('CUSTOMER'),
  storeName: z.string().max(100).optional().nullable(),
  shopSlug: z.string().max(100).optional().nullable(),
  referralCode: z.string().max(50).optional().nullable(),
  otpVerified: z.boolean().optional(),
})

export type RegisterInput = z.infer<typeof RegisterSchema>

export const SendOtpSchema = z.object({
  phone: z
    .string()
    .min(10, 'Valid phone number required')
    .max(20, 'Phone number too long'),
  purpose: z.enum(['REGISTER', 'RESET_PASSWORD', 'LOGIN']),
})

export type SendOtpInput = z.infer<typeof SendOtpSchema>

export const UpdateUserRoleSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
  role: z.enum(['ADMIN', 'ORDER_MANAGER', 'RETAILER', 'CUSTOMER']),
})

export type UpdateUserRoleInput = z.infer<typeof UpdateUserRoleSchema>

const UserProfileOptionalFields = {
  email: z.string().email('Invalid email address').optional().or(z.literal('')).nullable(),
  role: z.enum(['ADMIN', 'ORDER_MANAGER', 'RETAILER', 'CUSTOMER']).optional(),
  phoneVerified: z.boolean().optional(),
  address: z.string().max(500).optional().nullable(),
  dateOfBirth: z.string().optional().nullable(),
  maritalStatus: z.string().max(50).optional().nullable(),
  marriageDay: z.string().optional().nullable(),
  occupation: z.string().max(120).optional().nullable(),
  storeName: z.string().max(100).optional().nullable(),
}

export const AdminCreateUserSchema = z.object({
  phone: z.string().min(10, 'Valid phone number required').max(20, 'Phone number too long'),
  name: z.string().min(2, 'Name must be at least 2 characters').max(100, 'Name cannot exceed 100 characters'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100, 'Password cannot exceed 100 characters'),
  ...UserProfileOptionalFields,
  role: z.enum(['ADMIN', 'ORDER_MANAGER', 'RETAILER', 'CUSTOMER']).optional().default('CUSTOMER'),
})

export type AdminCreateUserInput = z.infer<typeof AdminCreateUserSchema>

export const AdminUpdateUserSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
  phone: z.string().min(10, 'Valid phone number required').max(20, 'Phone number too long').optional(),
  name: z.string().min(2, 'Name must be at least 2 characters').max(100, 'Name cannot exceed 100 characters').optional(),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100).optional().or(z.literal('')).nullable(),
  ...UserProfileOptionalFields,
})

export type AdminUpdateUserInput = z.infer<typeof AdminUpdateUserSchema>

// ==========================================
// User Output Projections (Response DTOs)
// ==========================================

/**
 * Public User DTO.
 * Explicitly omits sensitive fields such as `password`.
 */
export interface UserDTO {
  id: string
  phone: string
  email: string | null
  name: string
  role: 'ADMIN' | 'ORDER_MANAGER' | 'RETAILER' | 'CUSTOMER'
  phoneVerified?: boolean
  address?: string | null
  dateOfBirth?: string | null
  maritalStatus?: string | null
  marriageDay?: string | null
  occupation?: string | null
  storeName?: string | null
  storeOwnerId?: string | null
  storeRole?: string | null
  avatar?: string | null
  shopSlug?: string | null
  shopBanner?: string | null
  shopBio?: string | null
  affiliateCode?: string | null
  affiliateCommissionRate?: number | null
  affiliateBalance?: number | null
  referredById?: string | null
  createdAt?: string
}

export function toUserDTO(user: {
  id: string
  phone: string
  email?: string | null
  name: string
  role: string
  phoneVerified?: boolean | null
  address?: string | null
  dateOfBirth?: Date | string | null
  maritalStatus?: string | null
  marriageDay?: Date | string | null
  occupation?: string | null
  storeName?: string | null
  storeOwnerId?: string | null
  storeRole?: string | null
  avatar?: string | null
  shopSlug?: string | null
  shopBanner?: string | null
  shopBio?: string | null
  affiliateCode?: string | null
  affiliateCommissionRate?: number | null
  affiliateBalance?: number | null
  referredById?: string | null
  createdAt?: Date | string
}): UserDTO {
  return {
    id: user.id,
    phone: user.phone,
    email: user.email || null,
    name: user.name,
    role: (['ADMIN', 'ORDER_MANAGER', 'RETAILER', 'CUSTOMER'].includes(user.role)
      ? user.role
      : 'CUSTOMER') as 'ADMIN' | 'ORDER_MANAGER' | 'RETAILER' | 'CUSTOMER',
    phoneVerified: Boolean(user.phoneVerified),
    address: user.address || null,
    dateOfBirth: user.dateOfBirth
      ? typeof user.dateOfBirth === 'string'
        ? user.dateOfBirth
        : user.dateOfBirth.toISOString()
      : null,
    maritalStatus: user.maritalStatus || null,
    marriageDay: user.marriageDay
      ? typeof user.marriageDay === 'string'
        ? user.marriageDay
        : user.marriageDay.toISOString()
      : null,
    occupation: user.occupation || null,
    storeName: user.storeName || null,
    storeOwnerId: user.storeOwnerId || null,
    storeRole: user.storeRole || null,
    avatar: user.avatar || null,
    shopSlug: user.shopSlug || null,
    shopBanner: user.shopBanner || null,
    shopBio: user.shopBio || null,
    affiliateCode: user.affiliateCode || null,
    affiliateCommissionRate: user.affiliateCommissionRate !== undefined ? user.affiliateCommissionRate : null,
    affiliateBalance: user.affiliateBalance !== undefined ? user.affiliateBalance : null,
    referredById: user.referredById || null,
    createdAt: user.createdAt
      ? typeof user.createdAt === 'string'
        ? user.createdAt
        : user.createdAt.toISOString()
      : undefined,
  }
}
