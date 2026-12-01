'use client'

import React, { useState } from 'react'
import {
  ShieldCheck,
  Shield,
  CheckCircle2,
  Lock,
  Layers,
  Save,
  RotateCcw,
  Sparkles,
  Users,
  Package,
  ShoppingCart,
  TrendingUp,
  UserCog,
  Building2,
  Sliders,
  Zap,
  Truck,
  Flame,
  Navigation,
  Headphones,
  Info,
  Check,
  Loader2,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { toast } from 'sonner'
import {
  DASHBOARD_MENU_DEFINITIONS,
  DEFAULT_ROLE_PERMISSIONS,
  type RolePermissionsMap,
  type UserRole,
  type MenuItemDefinition,
} from '@/lib/permissions'

interface RolePermissionsPanelProps {
  initialPermissions?: RolePermissionsMap
  onPermissionsUpdated?: (newMap: RolePermissionsMap) => void
}

const ROLE_METADATA: Record<
  UserRole,
  {
    title: string
    titleBn: string
    badgeColor: string
    description: string
    isSuperAdmin?: boolean
  }
> = {
  ADMIN: {
    title: 'Super Administrator',
    titleBn: 'সুপার এডমিনিস্ট্রেটর',
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-300',
    description: 'Full master privileges. Has access to all menus, system settings, and configuration.',
    isSuperAdmin: true,
  },
  ORDER_MANAGER: {
    title: 'Order Manager (Staff)',
    titleBn: 'অর্ডার প্রসেসিং স্টাফ',
    badgeColor: 'bg-blue-100 text-blue-800 border-blue-300',
    description: 'Order fulfillment staff. Can process customer orders, update shipping, view items, and manage customer service without modifying core system architecture.',
  },
  RETAILER: {
    title: 'Retailer (Store Owner / Seller)',
    titleBn: 'ভেন্ডর / মার্চেন্ট বিক্রেতা',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    description: 'Third-party store merchants. Can manage their own product listings, inventory, and store-specific orders.',
  },
  CUSTOMER: {
    title: 'Customer (Shopper)',
    titleBn: 'সাধারণ গ্রাহক',
    badgeColor: 'bg-slate-100 text-slate-800 border-slate-300',
    description: 'Registered end-users. View personal order history, shipment tracking, account profile, and security settings.',
  },
}

// Map menu IDs to Lucide icons
const MENU_ICONS: Record<string, React.ReactNode> = {
  overview: <TrendingUp className="w-4 h-4 text-sky-600" />,
  profile: <UserCog className="w-4 h-4 text-indigo-600" />,
  products: <Package className="w-4 h-4 text-amber-600" />,
  categories: <Layers className="w-4 h-4 text-emerald-600" />,
  orders: <ShoppingCart className="w-4 h-4 text-sky-600" />,
  users: <Users className="w-4 h-4 text-purple-600" />,
  analytics: <TrendingUp className="w-4 h-4 text-teal-600" />,
  'about-contact-cms': <Building2 className="w-4 h-4 text-blue-600" />,
  sliders: <Sliders className="w-4 h-4 text-cyan-600" />,
  'promo-banner': <Zap className="w-4 h-4 text-amber-500" />,
  'delivery-setup': <Truck className="w-4 h-4 text-emerald-600" />,
  'flash-sale': <Flame className="w-4 h-4 text-rose-500" />,
  'topbar-config': <Navigation className="w-4 h-4 text-sky-500" />,
  'hero-side-banners': <Sparkles className="w-4 h-4 text-amber-500" />,
  'customer-care': <Headphones className="w-4 h-4 text-sky-600" />,
  'role-permissions': <ShieldCheck className="w-4 h-4 text-purple-600" />,
}

export function RolePermissionsPanel({
  initialPermissions = DEFAULT_ROLE_PERMISSIONS,
  onPermissionsUpdated,
}: RolePermissionsPanelProps) {
  // Current working permissions map
  const [permissions, setPermissions] = useState<RolePermissionsMap>(() => ({
    ...DEFAULT_ROLE_PERMISSIONS,
    ...initialPermissions,
  }))

  // Currently active role being edited
  const [selectedRole, setSelectedRole] = useState<UserRole>('ORDER_MANAGER')
  const [isSaving, setIsSaving] = useState(false)

  const activeRoleMeta = ROLE_METADATA[selectedRole]
  const currentAssignedMenus = new Set(permissions[selectedRole] || [])

  // Toggle a menu for the selected role
  const handleToggleMenu = (menuId: string) => {
    if (selectedRole === 'ADMIN') return // Admin always has everything

    setPermissions((prev) => {
      const currentList = prev[selectedRole] || []
      const nextList = currentList.includes(menuId)
        ? currentList.filter((id) => id !== menuId)
        : [...currentList, menuId]

      return {
        ...prev,
        [selectedRole]: nextList,
      }
    })
  }

  // Grant all menus to the selected role
  const handleGrantAll = () => {
    if (selectedRole === 'ADMIN') return
    const allNonAdminMenus = DASHBOARD_MENU_DEFINITIONS.filter((m) => !m.adminOnly).map((m) => m.id)
    setPermissions((prev) => ({
      ...prev,
      [selectedRole]: allNonAdminMenus,
    }))
    toast.info(`Granted all non-admin menus to ${activeRoleMeta.title}`)
  }

  // Reset selected role to factory default
  const handleResetToDefault = () => {
    setPermissions((prev) => ({
      ...prev,
      [selectedRole]: [...DEFAULT_ROLE_PERMISSIONS[selectedRole]],
    }))
    toast.info(`Reset ${activeRoleMeta.title} permissions to default`)
  }

  // Save changes to API (/api/config)
  const handleSave = async () => {
    setIsSaving(true)
    try {
      const res = await fetch('/api/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: 'role_menu_permissions',
          value: permissions,
        }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Failed to save permissions')
      }

      toast.success(
        `Role permissions saved successfully! Users with ${activeRoleMeta.title} role will see updated menus upon login.`
      )
      if (onPermissionsUpdated) {
        onPermissionsUpdated(permissions)
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to save role permissions')
    } finally {
      setIsSaving(false)
    }
  }

  const coreMenus = DASHBOARD_MENU_DEFINITIONS.filter((m) => m.group === 'core')
  const setupMenus = DASHBOARD_MENU_DEFINITIONS.filter((m) => m.group === 'setup')

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 bg-gradient-to-r from-sky-900 to-indigo-900 text-white rounded-2xl shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-sky-300" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Role-Based Authorization & Menu Access</h2>
              <span className="text-xs text-sky-200">ভূমিকা অনুযায়ী মেনু অ্যাক্সেস কন্ট্রোল</span>
            </div>
          </div>
          <p className="text-xs text-sky-100/80 max-w-2xl leading-relaxed pt-1">
            Assign and restrict dashboard sidebar menus for each role. When a user logs in, their navigation sidebar dynamically renders only their authorized menus, preventing access to restricted system controls.
          </p>
        </div>

        <Button
          onClick={handleSave}
          disabled={isSaving}
          className="bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-xs px-5 h-9 gap-2 shadow-sm shrink-0"
        >
          {isSaving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          <span>Save All Permissions</span>
        </Button>
      </div>

      {/* Role Selector Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {(['ORDER_MANAGER', 'RETAILER', 'CUSTOMER', 'ADMIN'] as UserRole[]).map((role) => {
          const isSelected = selectedRole === role
          const meta = ROLE_METADATA[role]
          const menuCount = (permissions[role] || []).length

          return (
            <button
              key={role}
              type="button"
              onClick={() => setSelectedRole(role)}
              className={`p-3.5 rounded-xl border text-left transition-all relative select-none ${
                isSelected
                  ? 'bg-sky-50/80 border-sky-400 ring-2 ring-sky-300/60 shadow-sm'
                  : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="text-xs font-bold text-slate-900 truncate">{meta.title}</span>
                {isSelected && <span className="w-2 h-2 rounded-full bg-sky-600 shrink-0" />}
              </div>
              <div className="text-[11px] text-slate-500 truncate">{meta.titleBn}</div>
              <div className="mt-2 flex items-center gap-1.5">
                <Badge variant="outline" className={`text-[10px] font-semibold ${meta.badgeColor}`}>
                  {meta.isSuperAdmin ? 'Full Access' : `${menuCount} Menus Active`}
                </Badge>
              </div>
            </button>
          )
        })}
      </div>

      {/* Selected Role Status & Quick Controls */}
      <Card className="p-4 bg-slate-50/70 border border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-sky-100 flex items-center justify-center text-sky-700 font-bold shrink-0">
            <Shield className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-bold text-sm text-slate-900">{activeRoleMeta.title}</h3>
              <Badge variant="outline" className={`text-xs ${activeRoleMeta.badgeColor}`}>
                {selectedRole}
              </Badge>
            </div>
            <p className="text-xs text-slate-600 mt-0.5 line-clamp-1">{activeRoleMeta.description}</p>
          </div>
        </div>

        {selectedRole !== 'ADMIN' ? (
          <div className="flex items-center gap-2 shrink-0">
            <Button
              size="sm"
              variant="outline"
              onClick={handleGrantAll}
              className="h-8 text-xs bg-white hover:bg-slate-100 text-slate-700 gap-1.5"
            >
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              <span>Grant All</span>
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={handleResetToDefault}
              className="h-8 text-xs bg-white hover:bg-slate-100 text-slate-700 gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
              <span>Reset Default</span>
            </Button>
          </div>
        ) : (
          <div className="text-xs font-semibold text-purple-700 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            <span>Super Admin has permanent full access to all menus</span>
          </div>
        )}
      </Card>

      {/* Menu Permission Checklists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Category 1: Account & Core Operations */}
        <Card className="p-5 border-slate-200 shadow-xs space-y-4">
          <div className="pb-2 border-b border-slate-100">
            <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Package className="w-4 h-4 text-sky-600" />
              <span>Account &amp; Core Operations</span>
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Daily business tasks, order processing, products, and analytics
            </p>
          </div>

          <div className="divide-y divide-slate-100">
            {coreMenus.map((menu) => {
              const isChecked = selectedRole === 'ADMIN' ? true : currentAssignedMenus.has(menu.id)
              const isDisabled = selectedRole === 'ADMIN' || menu.adminOnly

              return (
                <div
                  key={menu.id}
                  className={`py-3 flex items-center justify-between gap-3 transition-colors ${
                    isChecked ? 'bg-sky-50/20' : 'opacity-70'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="p-1.5 rounded-lg bg-slate-100 shrink-0 mt-0.5">
                      {MENU_ICONS[menu.id] || <Layers className="w-4 h-4 text-slate-500" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-xs text-slate-900">{menu.label}</span>
                        <span className="text-[11px] text-slate-400">({menu.labelBn})</span>
                        {menu.adminOnly && (
                          <Badge variant="outline" className="text-[9px] bg-purple-50 text-purple-700 border-purple-200">
                            Admin Only
                          </Badge>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">{menu.description}</p>
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center gap-2 pl-2">
                    <span
                      className={`text-[10px] font-semibold ${
                        isChecked ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    >
                      {isChecked ? 'Enabled' : 'Hidden'}
                    </span>
                    <Switch
                      checked={isChecked}
                      disabled={isDisabled}
                      onCheckedChange={() => handleToggleMenu(menu.id)}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </Card>

        {/* Category 2: Website Setup & Configuration */}
        <Card className="p-5 border-slate-200 shadow-xs space-y-4">
          <div className="pb-2 border-b border-slate-100">
            <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-indigo-600" />
              <span>Website Setup &amp; Configuration</span>
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Store branding, banners, delivery channel setups, and customer care
            </p>
          </div>

          <div className="divide-y divide-slate-100">
            {setupMenus.map((menu) => {
              const isChecked = selectedRole === 'ADMIN' ? true : currentAssignedMenus.has(menu.id)
              const isDisabled = selectedRole === 'ADMIN' || menu.adminOnly

              return (
                <div
                  key={menu.id}
                  className={`py-3 flex items-center justify-between gap-3 transition-colors ${
                    isChecked ? 'bg-sky-50/20' : 'opacity-70'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="p-1.5 rounded-lg bg-slate-100 shrink-0 mt-0.5">
                      {MENU_ICONS[menu.id] || <Sliders className="w-4 h-4 text-slate-500" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-xs text-slate-900">{menu.label}</span>
                        <span className="text-[11px] text-slate-400">({menu.labelBn})</span>
                        {menu.adminOnly && (
                          <Badge variant="outline" className="text-[9px] bg-purple-50 text-purple-700 border-purple-200">
                            Admin Only
                          </Badge>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">{menu.description}</p>
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center gap-2 pl-2">
                    <span
                      className={`text-[10px] font-semibold ${
                        isChecked ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    >
                      {isChecked ? 'Enabled' : 'Hidden'}
                    </span>
                    <Switch
                      checked={isChecked}
                      disabled={isDisabled}
                      onCheckedChange={() => handleToggleMenu(menu.id)}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </Card>
      </div>

      {/* Floating Save Reminder */}
      <div className="p-4 rounded-xl border border-sky-200 bg-sky-50 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 text-xs text-sky-900 font-medium">
          <Info className="w-4 h-4 text-sky-600 shrink-0" />
          <span>
            Changes to role permissions apply globally in real-time. Make sure to click <strong>Save All Permissions</strong> to persist them to the database.
          </span>
        </div>
        <Button
          onClick={handleSave}
          disabled={isSaving}
          size="sm"
          className="bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs px-4 h-8 gap-1.5 shrink-0"
        >
          {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          <span>Save Permissions</span>
        </Button>
      </div>
    </div>
  )
}

