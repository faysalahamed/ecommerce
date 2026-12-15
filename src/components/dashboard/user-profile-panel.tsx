'use client'

import React, { useState, useRef } from 'react'
import {
  User as UserIcon,
  Mail,
  Phone,
  MapPin,
  Lock,
  Eye,
  EyeOff,
  Camera,
  Check,
  ShieldCheck,
  Building2,
  Calendar,
  Loader2,
  AlertCircle,
  KeyRound,
  Copy,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { useStore, type UserFE } from '@/lib/store'
import { copyToClipboard } from '@/lib/clipboard'

interface UserProfilePanelProps {
  user: UserFE
  onUserUpdated?: (updated: UserFE) => void
}

export function UserProfilePanel({ user, onUserUpdated }: UserProfilePanelProps) {
  const { setUser } = useStore()

  // --------------------------------------------------------------------------
  // Personal Info Form State
  // --------------------------------------------------------------------------
  const [name, setName] = useState(user.name || '')
  const [email, setEmail] = useState(user.email || '')
  const [phone, setPhone] = useState(user.phone || '')
  const [address, setAddress] = useState(user.address || '')
  const [dateOfBirth, setDateOfBirth] = useState(
    user.dateOfBirth ? String(user.dateOfBirth).slice(0, 10) : ''
  )
  const [maritalStatus, setMaritalStatus] = useState(user.maritalStatus || '')
  const [marriageDay, setMarriageDay] = useState(
    user.marriageDay ? String(user.marriageDay).slice(0, 10) : ''
  )
  const [occupation, setOccupation] = useState(user.occupation || '')
  const [storeName, setStoreName] = useState(user.storeName || '')
  const [shopSlug, setShopSlug] = useState(user.shopSlug || '')
  const [shopBanner, setShopBanner] = useState(user.shopBanner || '')
  const [shopBio, setShopBio] = useState(user.shopBio || '')
  const [affiliateCode, setAffiliateCode] = useState(user.affiliateCode || '')
  const [avatar, setAvatar] = useState(user.avatar || '')

  const [savingProfile, setSavingProfile] = useState(false)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // --------------------------------------------------------------------------
  // Password Form State
  // --------------------------------------------------------------------------
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrentPw, setShowCurrentPw] = useState(false)
  const [showNewPw, setShowNewPw] = useState(false)
  const [showConfirmPw, setShowConfirmPw] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)

  // --------------------------------------------------------------------------
  // Avatar Upload Handler
  // --------------------------------------------------------------------------
  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file (PNG, JPG, WebP)')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must be under 5MB')
      return
    }

    setUploadingAvatar(true)
    try {
      const formData = new FormData()
      formData.append('files', file)

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Failed to upload image')
      }

      if (data.urls && data.urls.length > 0) {
        const newAvatarUrl = data.urls[0]
        setAvatar(newAvatarUrl)
        toast.success('Avatar uploaded! Click "Save Changes" to apply.')
      }
    } catch (err: any) {
      toast.error(err.message || 'Avatar upload failed')
    } finally {
      setUploadingAvatar(false)
    }
  }

  // --------------------------------------------------------------------------
  // Save Personal Info
  // --------------------------------------------------------------------------
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!name.trim()) {
      toast.error('Full name is required')
      return
    }

    setSavingProfile(true)
    try {
      const res = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim() || null,
          phone: phone.trim() || undefined,
          address: address.trim() || null,
          dateOfBirth: dateOfBirth || null,
          maritalStatus: maritalStatus || null,
          marriageDay: marriageDay || null,
          occupation: occupation.trim() || null,
          storeName: storeName.trim() || null,
          shopSlug: shopSlug.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '') || null,
          shopBanner: shopBanner.trim() || null,
          shopBio: shopBio.trim() || null,
          affiliateCode: affiliateCode.trim().toUpperCase() || null,
          avatar: avatar.trim() || null,
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update profile')
      }

      toast.success('Personal information updated successfully!')
      if (data.user) {
        setUser(data.user)
        onUserUpdated?.(data.user)
      }
    } catch (err: any) {
      toast.error(err.message || 'Error updating profile')
    } finally {
      setSavingProfile(false)
    }
  }

  // --------------------------------------------------------------------------
  // Save Password Change
  // --------------------------------------------------------------------------
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!newPassword) {
      toast.error('Please enter a new password')
      return
    }

    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters long')
      return
    }

    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match')
      return
    }

    setSavingPassword(true)
    try {
      const res = await fetch('/api/user/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Failed to change password')
      }

      toast.success('Password changed successfully!')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err: any) {
      toast.error(err.message || 'Error changing password')
    } finally {
      setSavingPassword(false)
    }
  }

  const roleBadgeColor = {
    ADMIN: 'bg-rose-50 text-rose-700 border-rose-200',
    ORDER_MANAGER: 'bg-purple-50 text-purple-700 border-purple-200',
    RETAILER: 'bg-amber-50 text-amber-700 border-amber-200',
    CUSTOMER: 'bg-sky-50 text-sky-700 border-sky-200',
  }[user.role] || 'bg-gray-50 text-gray-700 border-gray-200'

  return (
    <div className="space-y-6">
      {/* -------------------------------------------------------------------- */}
      {/* 1. Profile Hero Card                                                 */}
      {/* -------------------------------------------------------------------- */}
      <Card className="p-6 border-gray-200 shadow-xs bg-linear-to-r from-sky-50/70 via-white to-sky-50/30">
        <div className="flex flex-col sm:flex-row items-center gap-5">
          {/* Avatar with Camera Overlay */}
          <div className="relative group shrink-0">
            <div className="w-20 h-20 rounded-full bg-linear-to-tr from-sky-600 to-sky-400 text-white flex items-center justify-center text-2xl font-black shadow-md overflow-hidden border-3 border-white">
              {avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatar}
                  alt={user.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{user.name.charAt(0).toUpperCase()}</span>
              )}
            </div>
            <button
              type="button"
              disabled={uploadingAvatar}
              onClick={() => fileInputRef.current?.click()}
              className="absolute bottom-0 right-0 p-1.5 rounded-full bg-sky-600 hover:bg-sky-700 text-white shadow-md border-2 border-white transition cursor-pointer"
              title="Upload new avatar"
            >
              {uploadingAvatar ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Camera className="h-3.5 w-3.5" />
              )}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAvatarFileChange}
            />
          </div>

          {/* User Details Headline */}
          <div className="text-center sm:text-left flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h2 className="text-xl font-bold text-gray-900 truncate">{user.name}</h2>
              <Badge variant="outline" className={`text-[11px] font-bold uppercase tracking-wider ${roleBadgeColor}`}>
                {user.role}
              </Badge>
              {user.phoneVerified && (
                <Badge variant="outline" className="text-[10px] bg-emerald-50 text-emerald-700 border-emerald-200 flex items-center gap-1 font-semibold">
                  <ShieldCheck className="h-3 w-3" /> Verified Phone
                </Badge>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-1 flex flex-wrap items-center justify-center sm:justify-start gap-4">
              <span className="flex items-center gap-1">
                <Phone className="h-3.5 w-3.5 text-gray-400" /> {user.phone}
              </span>
              {user.email && (
                <span className="flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5 text-gray-400" /> {user.email}
                </span>
              )}
              {user.createdAt && (
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-gray-400" /> Joined{' '}
                  {new Date(user.createdAt).toLocaleDateString(undefined, {
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              )}
            </p>
          </div>
        </div>
      </Card>

      {/* -------------------------------------------------------------------- */}
      {/* 2. Two-Column Layout: Personal Info & Security/Password              */}
      {/* -------------------------------------------------------------------- */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* =================================================================== */}
        {/* CARD A: Personal Information                                        */}
        {/* =================================================================== */}
        <Card className="p-5 border-gray-200 shadow-xs flex flex-col justify-between">
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="pb-3 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <UserIcon className="h-4 w-4 text-[#0284C7]" />
                  Personal Information
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Update your contact details and default delivery destination.
                </p>
              </div>
            </div>

            {/* Full Name */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                Full Name <span className="text-red-500">*</span>
              </Label>
              <div className="relative">
                <UserIcon className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full legal or display name"
                  className="pl-9 h-9 text-xs"
                  required
                />
              </div>
            </div>

            {/* Phone Number */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                Phone Number <span className="text-red-500">*</span>
              </Label>
              <div className="relative">
                <Phone className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 01712345678"
                  className="pl-9 h-9 text-xs"
                  required
                />
              </div>
              <p className="text-[11px] text-gray-400">Used for OTP verification, order delivery updates, and SMS alerts.</p>
            </div>

            {/* Email Address */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                Email Address
              </Label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="pl-9 h-9 text-xs"
                />
              </div>
              <p className="text-[11px] text-gray-400">Order receipts and account notifications will be sent here.</p>
            </div>

            {/* Date of Birth & Occupation */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                  Date of Birth
                </Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-2.5 h-4 w-4 text-gray-400 pointer-events-none" />
                  <Input
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className="pl-9 h-9 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                  Occupation
                </Label>
                <Input
                  value={occupation}
                  onChange={(e) => setOccupation(e.target.value)}
                  placeholder="e.g. Engineer, Business, Student"
                  className="h-9 text-xs"
                />
              </div>
            </div>

            {/* Marital Status & Marriage Day */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                  Marital Status
                </Label>
                <select
                  value={maritalStatus}
                  onChange={(e) => setMaritalStatus(e.target.value)}
                  className="w-full h-9 rounded-md border border-input bg-white px-3 text-xs"
                >
                  <option value="">Select status</option>
                  <option value="SINGLE">Single</option>
                  <option value="MARRIED">Married</option>
                  <option value="DIVORCED">Divorced</option>
                  <option value="WIDOWED">Widowed</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                  Marriage Day
                </Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-2.5 h-4 w-4 text-gray-400 pointer-events-none" />
                  <Input
                    type="date"
                    value={marriageDay}
                    onChange={(e) => setMarriageDay(e.target.value)}
                    className="pl-9 h-9 text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Store Configuration (for Retailer/Admin) */}
            {(user.role === 'RETAILER' || user.role === 'ADMIN') && (
              <>
                {/* Store Name */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                    Store / Vendor Name
                  </Label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                    <Input
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      placeholder="e.g. TechZone Official Store"
                      className="pl-9 h-9 text-xs"
                    />
                  </div>
                  <p className="text-[11px] text-gray-400">Displayed on your seller profile and product listings.</p>
                </div>

                {/* Unique Shop Username / Slug */}
                <div className="space-y-1.5 p-3 rounded-xl bg-sky-50/70 border border-sky-200/80">
                  <Label className="text-xs font-bold text-sky-900 flex items-center gap-1.5">
                    Unique Shop Username (Direct URL Slug) <span className="text-red-500">*</span>
                  </Label>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-mono text-gray-500 select-none bg-white px-2 py-1.5 rounded border border-gray-200">
                      /shop/
                    </span>
                    <Input
                      value={shopSlug}
                      onChange={(e) => setShopSlug(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))}
                      placeholder="your-shop-name"
                      className="h-9 text-xs font-mono font-bold bg-white"
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-sky-700 pt-1">
                    <span className="truncate">
                      Direct Link: <strong>{typeof window !== 'undefined' ? window.location.origin : ''}/shop/{shopSlug || 'your-slug'}</strong>
                    </span>
                    {shopSlug && (
                      <button
                        type="button"
                        onClick={async () => {
                          const url = `${window.location.origin}/shop/${shopSlug}`
                          await copyToClipboard(url)
                          toast.success('Shop link copied to clipboard!')
                        }}
                        className="font-bold underline shrink-0 ml-2 hover:text-sky-900 cursor-pointer"
                      >
                        Copy Link
                      </button>
                    )}
                  </div>
                </div>

                {/* Shop Bio */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-gray-700">
                    Store Bio / Tagline
                  </Label>
                  <Textarea
                    value={shopBio}
                    onChange={(e) => setShopBio(e.target.value)}
                    placeholder="Short description of your store and products..."
                    className="text-xs min-h-[60px] resize-none"
                  />
                </div>

                {/* Shop Banner Image URL */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-gray-700">
                    Shop Header Banner Image URL
                  </Label>
                  <Input
                    value={shopBanner}
                    onChange={(e) => setShopBanner(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="h-9 text-xs"
                  />
                  <p className="text-[11px] text-gray-400">Custom banner shown at the top of your shop storefront.</p>
                </div>
              </>
            )}

            {/* Affiliate Representative Section */}
            <div className="space-y-1.5 p-3 rounded-xl bg-purple-50/70 border border-purple-200/80">
              <Label className="text-xs font-bold text-purple-900 flex items-center justify-between">
                <span>Affiliate Representative Code &amp; Referral Link</span>
                <span className="text-[10px] font-normal text-purple-700">Earn commission on every referral</span>
              </Label>
              <div className="flex items-center gap-2 pt-1">
                <Input
                  value={affiliateCode}
                  onChange={(e) => setAffiliateCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
                  placeholder="e.g. AFF-YOURCODE"
                  className="h-8 text-xs font-mono font-bold uppercase bg-white max-w-[200px]"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    const affUrl = `${window.location.origin}/?ref=${affiliateCode || user.id}`
                    await copyToClipboard(affUrl)
                    toast.success(`Referral link copied: ${affUrl}`)
                  }}
                  className="h-8 text-xs text-purple-700 border-purple-200 hover:bg-purple-100"
                >
                  <Copy className="h-3.5 w-3.5 mr-1" /> Copy Referral Link
                </Button>
              </div>
            </div>

            {/* Delivery Address */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                Delivery / Shipping Address
              </Label>
              <div className="relative">
                <Textarea
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House / Flat #, Road, Area, Thana, District"
                  className="text-xs min-h-[75px] resize-none"
                />
              </div>
              <p className="text-[11px] text-gray-400">Auto-filled during checkout to save your time.</p>
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <Button
                type="submit"
                disabled={savingProfile}
                className="w-full text-xs h-9 bg-sky-600 hover:bg-sky-700 text-white font-semibold"
              >
                {savingProfile ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                    Saving Changes...
                  </>
                ) : (
                  <>
                    <Check className="h-3.5 w-3.5 mr-1.5" />
                    Save Personal Information
                  </>
                )}
              </Button>
            </div>
          </form>
        </Card>

        {/* =================================================================== */}
        {/* CARD B: Password & Security                                         */}
        {/* =================================================================== */}
        <Card className="p-5 border-gray-200 shadow-xs flex flex-col justify-between">
          <form onSubmit={handleChangePassword} className="space-y-4">
            <div className="pb-3 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-[#0284C7]" />
                  Change Password
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Protect your account with a strong, secure password.
                </p>
              </div>
            </div>

            {/* Security Tip Box */}
            <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-lg text-amber-900 text-xs flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5 text-[11px]">
                <p className="font-semibold text-amber-950">Password Requirements:</p>
                <p className="text-amber-800">Must be at least 6 characters long. Use a combination of letters, numbers, and symbols for best security.</p>
              </div>
            </div>

            {/* Current Password */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                Current Password <span className="text-red-500">*</span>
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                <Input
                  type={showCurrentPw ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="pl-9 pr-9 h-9 text-xs"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPw(!showCurrentPw)}
                  className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  {showCurrentPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                New Password <span className="text-red-500">*</span>
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                <Input
                  type={showNewPw ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="pl-9 pr-9 h-9 text-xs"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNewPw(!showNewPw)}
                  className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  {showNewPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Confirm New Password */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                Confirm New Password <span className="text-red-500">*</span>
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                <Input
                  type={showConfirmPw ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat new password"
                  className="pl-9 pr-9 h-9 text-xs"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPw(!showConfirmPw)}
                  className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  {showConfirmPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {newPassword && confirmPassword && (
                <p className={`text-[11px] font-semibold flex items-center gap-1 ${newPassword === confirmPassword ? 'text-emerald-600' : 'text-red-500'}`}>
                  {newPassword === confirmPassword ? '✓ Passwords match' : '✕ Passwords do not match'}
                </p>
              )}
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <Button
                type="submit"
                disabled={savingPassword || (Boolean(newPassword && confirmPassword) && newPassword !== confirmPassword)}
                className="w-full text-xs h-9 bg-sky-600 hover:bg-sky-700 text-white font-semibold"
              >
                {savingPassword ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                    Updating Password...
                  </>
                ) : (
                  <>
                    <KeyRound className="h-3.5 w-3.5 mr-1.5" />
                    Update Password
                  </>
                )}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  )
}
