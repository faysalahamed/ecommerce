'use client'

import React, { useState, useEffect, useMemo } from 'react'
import {
  ShieldCheck,
  Shield,
  CheckCircle2,
  Lock,
  Layers,
  Save,
  Plus,
  Trash2,
  Users,
  Search,
  Key,
  Ban,
  Check,
  Loader2,
  Sparkles,
  Eye,
  AlertCircle,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import {
  DASHBOARD_MENU_DEFINITIONS,
  DEFAULT_ROLE_PERMISSIONS,
  resolveEffectivePermissions,
  type RolePermissionsMap,
} from '@/lib/permissions'

interface RbacRoleItem {
  id: string
  name: string
  label: string
  description?: string | null
  isSystem: boolean
  menus: string[]
  rights: string[]
}

interface RbacRightItem {
  id: string
  key: string
  label: string
  module: string
  description?: string | null
  isSystem: boolean
}

interface RbacUserItem {
  id: string
  name: string
  phone: string
  email?: string | null
  role: string
  storeName?: string | null
  customMenus: string[]
  customRights: string[]
  deniedRights: string[]
}

interface RolePermissionsPanelProps {
  initialPermissions?: RolePermissionsMap
  onPermissionsUpdated?: (newMap: RolePermissionsMap) => void
}

export function RolePermissionsPanel({
  onPermissionsUpdated,
}: RolePermissionsPanelProps) {
  const [activeTab, setActiveTab] = useState<'roles' | 'rights' | 'users'>('roles')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [roles, setRoles] = useState<RbacRoleItem[]>([])
  const [rights, setRights] = useState<RbacRightItem[]>([])
  const [users, setUsers] = useState<RbacUserItem[]>([])

  // Selected Role editing state
  const [selectedRoleId, setSelectedRoleId] = useState<string>('')
  const [roleMenusDraft, setRoleMenusDraft] = useState<string[]>([])
  const [roleRightsDraft, setRoleRightsDraft] = useState<string[]>([])
  const [roleLabelDraft, setRoleLabelDraft] = useState('')
  const [roleDescDraft, setRoleDescDraft] = useState('')

  // Create Role Modal
  const [createRoleOpen, setCreateRoleOpen] = useState(false)
  const [newRoleName, setNewRoleName] = useState('')
  const [newRoleLabel, setNewRoleLabel] = useState('')
  const [newRoleDesc, setNewRoleDesc] = useState('')

  // Create Right Modal
  const [createRightOpen, setCreateRightOpen] = useState(false)
  const [newRightKey, setNewRightKey] = useState('')
  const [newRightLabel, setNewRightLabel] = useState('')
  const [newRightModule, setNewRightModule] = useState('products')
  const [newRightDesc, setNewRightDesc] = useState('')

  // User Assignment state
  const [userSearch, setUserSearch] = useState('')
  const [selectedUserId, setSelectedUserId] = useState<string>('')
  const [userRoleDraft, setUserRoleDraft] = useState<string>('CUSTOMER')
  const [userCustomMenusDraft, setUserCustomMenusDraft] = useState<string[]>([])
  const [userCustomRightsDraft, setUserCustomRightsDraft] = useState<string[]>([])
  const [userDeniedRightsDraft, setUserDeniedRightsDraft] = useState<string[]>([])

  const fetchRbacData = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/rbac')
      const data = await res.json()
      if (res.ok && data.ok) {
        setRoles(data.roles || [])
        setRights(data.rights || [])
        setUsers(data.users || [])

        if (data.roles?.length > 0 && !selectedRoleId) {
          const initialRole = data.roles.find((r: RbacRoleItem) => r.name === 'ORDER_MANAGER') || data.roles[0]
          selectRoleForEdit(initialRole)
        } else if (selectedRoleId) {
          const refreshed = data.roles.find((r: RbacRoleItem) => r.id === selectedRoleId)
          if (refreshed) selectRoleForEdit(refreshed)
        }

        if (data.users?.length > 0 && !selectedUserId) {
          selectUserForEdit(data.users[0])
        }
      } else {
        toast.error(data.error || 'Failed to load RBAC data')
      }
    } catch {
      toast.error('Network error loading RBAC')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRbacData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const selectRoleForEdit = (role: RbacRoleItem) => {
    setSelectedRoleId(role.id)
    setRoleLabelDraft(role.label)
    setRoleDescDraft(role.description || '')
    setRoleMenusDraft([...role.menus])
    setRoleRightsDraft([...role.rights])
  }

  const selectUserForEdit = (u: RbacUserItem) => {
    setSelectedUserId(u.id)
    setUserRoleDraft(u.role)
    setUserCustomMenusDraft([...(u.customMenus || [])])
    setUserCustomRightsDraft([...(u.customRights || [])])
    setUserDeniedRightsDraft([...(u.deniedRights || [])])
  }

  const selectedRole = useMemo(() => roles.find((r) => r.id === selectedRoleId) || null, [roles, selectedRoleId])
  const selectedUser = useMemo(() => users.find((u) => u.id === selectedUserId) || null, [users, selectedUserId])

  const rightsByModule = useMemo(() => {
    const groups: Record<string, RbacRightItem[]> = {}
    for (const r of rights) {
      if (!groups[r.module]) groups[r.module] = []
      groups[r.module].push(r)
    }
    return groups
  }, [rights])

  const filteredUsers = useMemo(() => {
    const q = userSearch.toLowerCase().trim()
    if (!q) return users
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q) ||
        (u.email && u.email.toLowerCase().includes(q)) ||
        u.role.toLowerCase().includes(q)
    )
  }, [users, userSearch])

  const userEffectivePreview = useMemo(() => {
    const roleObj = roles.find((r) => r.name === userRoleDraft)
    return resolveEffectivePermissions({
      role: userRoleDraft,
      roleMenus: roleObj?.menus || [],
      roleRights: roleObj?.rights || [],
      customMenus: userCustomMenusDraft,
      customRights: userCustomRightsDraft,
      deniedRights: userDeniedRightsDraft,
    })
  }, [roles, userRoleDraft, userCustomMenusDraft, userCustomRightsDraft, userDeniedRightsDraft])

  const toggleItem = (list: string[], item: string, setter: (v: string[]) => void) => {
    if (list.includes(item)) setter(list.filter((x) => x !== item))
    else setter([...list, item])
  }

  // Save Role menus & rights
  const handleSaveRole = async () => {
    if (!selectedRole) return
    setSaving(true)
    try {
      const res = await fetch('/api/rbac', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_role',
          roleId: selectedRole.id,
          label: roleLabelDraft,
          description: roleDescDraft,
          menus: roleMenusDraft,
          rights: roleRightsDraft,
        }),
      })
      const data = await res.json()
      if (res.ok && data.ok) {
        toast.success(`Saved permissions for role "${roleLabelDraft}"!`)
        await fetchRbacData()
        if (onPermissionsUpdated) {
          const map: any = { ...DEFAULT_ROLE_PERMISSIONS }
          for (const r of roles) {
            map[r.name] = r.id === selectedRole.id ? roleMenusDraft : r.menus
          }
          onPermissionsUpdated(map)
        }
      } else {
        toast.error(data.error || 'Failed to save role')
      }
    } catch {
      toast.error('Error saving role')
    } finally {
      setSaving(false)
    }
  }

  // Create new custom role
  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newRoleName.trim() || !newRoleLabel.trim()) {
      toast.error('Role key and display label are required')
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/api/rbac', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_role',
          name: newRoleName.trim(),
          label: newRoleLabel.trim(),
          description: newRoleDesc.trim(),
          menus: ['overview', 'profile'],
          rights: ['product.view'],
        }),
      })
      const data = await res.json()
      if (res.ok && data.ok) {
        toast.success(`Role "${data.role.label}" created!`)
        setCreateRoleOpen(false)
        setNewRoleName('')
        setNewRoleLabel('')
        setNewRoleDesc('')
        await fetchRbacData()
        selectRoleForEdit(data.role)
      } else {
        toast.error(data.error || 'Failed to create role')
      }
    } catch {
      toast.error('Network error creating role')
    } finally {
      setSaving(false)
    }
  }

  // Delete custom role
  const handleDeleteRole = async (role: RbacRoleItem) => {
    if (role.isSystem) return
    if (!confirm(`Delete custom role "${role.label}"?`)) return
    try {
      const res = await fetch(`/api/rbac?type=role&id=${encodeURIComponent(role.id)}`, { method: 'DELETE' })
      const data = await res.json()
      if (res.ok) {
        toast.success(data.message || 'Role deleted')
        setSelectedRoleId('')
        fetchRbacData()
      } else {
        toast.error(data.error || 'Failed to delete role')
      }
    } catch {
      toast.error('Error deleting role')
    }
  }

  // Create custom right
  const handleCreateRight = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newRightKey.trim() || !newRightLabel.trim()) {
      toast.error('Right key and label are required')
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/api/rbac', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_right',
          key: newRightKey.trim(),
          label: newRightLabel.trim(),
          module: newRightModule,
          description: newRightDesc.trim(),
        }),
      })
      const data = await res.json()
      if (res.ok && data.ok) {
        toast.success(`Right "${data.right.key}" created!`)
        setCreateRightOpen(false)
        setNewRightKey('')
        setNewRightLabel('')
        setNewRightDesc('')
        fetchRbacData()
      } else {
        toast.error(data.error || 'Failed to create right')
      }
    } catch {
      toast.error('Error creating right')
    } finally {
      setSaving(false)
    }
  }

  // Save direct user role & overrides
  const handleSaveUserPermissions = async () => {
    if (!selectedUser) return
    setSaving(true)
    try {
      const res = await fetch('/api/rbac', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_user_permissions',
          userId: selectedUser.id,
          role: userRoleDraft,
          customMenus: userCustomMenusDraft,
          customRights: userCustomRightsDraft,
          deniedRights: userDeniedRightsDraft,
        }),
      })
      const data = await res.json()
      if (res.ok && data.ok) {
        toast.success(`Updated permissions for ${selectedUser.name}!`)
        await fetchRbacData()
      } else {
        toast.error(data.error || 'Failed to update user permissions')
      }
    } catch {
      toast.error('Error updating user permissions')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center text-slate-400 gap-2">
        <Loader2 className="h-7 w-7 animate-spin text-sky-600" />
        <p className="text-xs">Loading Dynamic RBAC Engine...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Top Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-sky-900 to-indigo-950 rounded-2xl p-6 text-white shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-white/10 backdrop-blur-md">
                <ShieldCheck className="h-6 w-6 text-sky-300" />
              </span>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
                Dynamic RBAC — Roles, Rights &amp; Field Permissions
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-sky-200 max-w-2xl">
              Create custom roles and granular rights, assign dashboard menus, or configure direct user-level overrides (including view-only &amp; field-level restrictions).
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <Button
              type="button"
              onClick={() => setCreateRoleOpen(true)}
              className="bg-white text-sky-900 hover:bg-sky-50 font-bold text-xs h-9 rounded-xl shadow-xs"
            >
              <Plus className="h-3.5 w-3.5 mr-1" /> Create Role
            </Button>
            <Button
              type="button"
              onClick={() => setCreateRightOpen(true)}
              className="bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs h-9 rounded-xl shadow-xs"
            >
              <Key className="h-3.5 w-3.5 mr-1" /> Create Right
            </Button>
          </div>
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex items-center gap-2 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-2xs w-fit flex-wrap">
        <button
          type="button"
          onClick={() => setActiveTab('roles')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'roles' ? 'bg-sky-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Shield className="h-3.5 w-3.5" /> Roles &amp; Assignments ({roles.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'users' ? 'bg-sky-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Users className="h-3.5 w-3.5" /> Direct User Permissions ({users.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('rights')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'rights' ? 'bg-sky-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Key className="h-3.5 w-3.5" /> Rights Registry ({rights.length})
        </button>
      </div>

      {/* ================================================================= */}
      {/* TAB 1: ROLES & ASSIGNMENTS (Menus + Granular Rights)              */}
      {/* ================================================================= */}
      {activeTab === 'roles' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 4 Cols: Roles List */}
          <Card className="lg:col-span-4 p-4 rounded-2xl border-slate-200 bg-white space-y-2.5">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">Available Roles</span>
              <button
                type="button"
                onClick={() => setCreateRoleOpen(true)}
                className="text-xs font-bold text-sky-600 hover:underline flex items-center gap-0.5 cursor-pointer"
              >
                <Plus className="h-3 w-3" /> New Role
              </button>
            </div>

            <div className="space-y-1.5">
              {roles.map((r) => {
                const isSelected = r.id === selectedRoleId
                return (
                  <div
                    key={r.id}
                    onClick={() => selectRoleForEdit(r)}
                    className={`p-3 rounded-xl border transition cursor-pointer flex items-start justify-between gap-2 ${
                      isSelected
                        ? 'bg-sky-50 border-sky-400 ring-1 ring-sky-300'
                        : 'bg-slate-50/70 border-slate-200 hover:border-sky-200 hover:bg-white'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-slate-900">{r.label}</span>
                        <Badge variant="outline" className="text-[9px] font-mono">
                          {r.name}
                        </Badge>
                        {r.isSystem && (
                          <Badge className="bg-slate-200 text-slate-700 text-[9px]">System</Badge>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{r.description}</p>
                      <div className="flex items-center gap-2 mt-1.5 text-[10px] font-semibold text-sky-700">
                        <span>{r.menus.length} Menus</span>
                        <span>•</span>
                        <span>{r.rights.length} Rights</span>
                      </div>
                    </div>

                    {!r.isSystem && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDeleteRole(r)
                        }}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded"
                        title="Delete custom role"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </Card>

          {/* Right 8 Cols: Role Menus & Rights Editor */}
          {selectedRole && (
            <Card className="lg:col-span-8 p-5 rounded-2xl border-slate-200 bg-white space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900">{selectedRole.label}</h2>
                    <Badge className="bg-sky-100 text-sky-800 font-mono text-[10px]">{selectedRole.name}</Badge>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{selectedRole.description}</p>
                </div>

                <Button
                  type="button"
                  onClick={handleSaveRole}
                  disabled={saving}
                  className="bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs h-9 px-4 rounded-xl shrink-0"
                >
                  {saving ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Save className="h-3.5 w-3.5 mr-1.5" />}
                  Save Role Permissions
                </Button>
              </div>

              {/* Section A: Dashboard Menus Assignment */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Layers className="h-4 w-4 text-sky-600" />
                    Assigned Dashboard Menus ({roleMenusDraft.length})
                  </Label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {DASHBOARD_MENU_DEFINITIONS.map((m) => {
                    const checked = roleMenusDraft.includes(m.id)
                    return (
                      <div
                        key={m.id}
                        onClick={() => toggleItem(roleMenusDraft, m.id, setRoleMenusDraft)}
                        className={`p-2.5 rounded-xl border transition cursor-pointer flex items-center justify-between gap-2 ${
                          checked
                            ? 'bg-sky-50/80 border-sky-300 text-sky-900'
                            : 'bg-slate-50/60 border-slate-200 text-slate-600 hover:bg-white'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{m.label}</div>
                          <div className="text-[10px] text-slate-400 truncate">{m.group}</div>
                        </div>
                        <Switch checked={checked} onCheckedChange={() => toggleItem(roleMenusDraft, m.id, setRoleMenusDraft)} />
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Section B: Granular & Field-Level Rights */}
              <div className="space-y-4 pt-4 border-t border-slate-100">
                <Label className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Key className="h-4 w-4 text-emerald-600" />
                  Assigned Functional &amp; Field-Level Rights ({roleRightsDraft.length})
                </Label>

                <div className="space-y-4">
                  {Object.entries(rightsByModule).map(([mod, modRights]) => (
                    <div key={mod} className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-2.5">
                      <div className="text-[11px] font-black text-slate-700 uppercase tracking-wider flex items-center justify-between">
                        <span>Module: {mod}</span>
                        <span className="text-sky-600">
                          {modRights.filter((r) => roleRightsDraft.includes(r.key)).length} / {modRights.length} enabled
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {modRights.map((rt) => {
                          const enabled = roleRightsDraft.includes(rt.key)
                          const isFieldRight = rt.key.includes('.field.')
                          return (
                            <div
                              key={rt.key}
                              onClick={() => toggleItem(roleRightsDraft, rt.key, setRoleRightsDraft)}
                              className={`p-2.5 rounded-lg border transition cursor-pointer flex items-center justify-between gap-2 ${
                                enabled
                                  ? 'bg-white border-emerald-300 shadow-2xs'
                                  : 'bg-white/60 border-slate-200 opacity-75 hover:opacity-100'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-xs font-bold text-slate-900">{rt.label}</span>
                                  {isFieldRight && (
                                    <Badge className="bg-amber-100 text-amber-800 text-[9px]">Field</Badge>
                                  )}
                                </div>
                                <span className="text-[10px] font-mono text-slate-400 block">{rt.key}</span>
                              </div>
                              <Switch
                                checked={enabled}
                                onCheckedChange={() => toggleItem(roleRightsDraft, rt.key, setRoleRightsDraft)}
                              />
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: DIRECT USER PERMISSIONS (Role + Overrides + Denials)       */}
      {/* ================================================================= */}
      {activeTab === 'users' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 4 Cols: Searchable Users List */}
          <Card className="lg:col-span-4 p-4 rounded-2xl border-slate-200 bg-white space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <Input
                placeholder="Search user by name, phone, role..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="pl-8 h-9 text-xs rounded-xl"
              />
            </div>

            <div className="max-h-[540px] overflow-y-auto space-y-1.5 pr-1">
              {filteredUsers.map((u) => {
                const isSelected = u.id === selectedUserId
                const hasOverrides = u.customMenus.length > 0 || u.customRights.length > 0 || u.deniedRights.length > 0
                return (
                  <div
                    key={u.id}
                    onClick={() => selectUserForEdit(u)}
                    className={`p-3 rounded-xl border transition cursor-pointer ${
                      isSelected
                        ? 'bg-sky-50 border-sky-400 ring-1 ring-sky-300'
                        : 'bg-slate-50/70 border-slate-200 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 truncate">{u.name}</span>
                      <Badge variant="outline" className="text-[9px] font-mono shrink-0">
                        {u.role}
                      </Badge>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{u.phone || u.email}</div>
                    {hasOverrides && (
                      <span className="inline-block mt-1 text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded">
                        Custom Overrides Active
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          </Card>

          {/* Right 8 Cols: User Role & Direct Permission Overrides */}
          {selectedUser && (
            <Card className="lg:col-span-8 p-5 rounded-2xl border-slate-200 bg-white space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Direct Permissions: {selectedUser.name}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {selectedUser.phone} • Assign a base role, grant extra menus/rights, or explicitly deny specific rights (e.g. view-only product access).
                  </p>
                </div>
                <Button
                  type="button"
                  onClick={handleSaveUserPermissions}
                  disabled={saving}
                  className="bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs h-9 px-4 rounded-xl shrink-0"
                >
                  {saving ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Save className="h-3.5 w-3.5 mr-1.5" />}
                  Save User Permissions
                </Button>
              </div>

              {/* Base Role Selector */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-800">Assigned Base Role</Label>
                <select
                  value={userRoleDraft}
                  onChange={(e) => setUserRoleDraft(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800"
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.name}>
                      {r.label} ({r.name})
                    </option>
                  ))}
                </select>
              </div>

              {/* Direct Extra Menus */}
              <div className="space-y-2">
                <Label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-sky-600" />
                  Direct Menu Grants (In addition to Role Menus)
                </Label>
                <div className="flex flex-wrap gap-1.5">
                  {DASHBOARD_MENU_DEFINITIONS.map((m) => {
                    const active = userCustomMenusDraft.includes(m.id)
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggleItem(userCustomMenusDraft, m.id, setUserCustomMenusDraft)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                          active
                            ? 'bg-sky-600 text-white border-sky-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-sky-300'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {m.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Direct Grant vs Explicit Deny for Rights */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <Label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Key className="h-3.5 w-3.5 text-emerald-600" />
                  Direct Right Grants &amp; Explicit Denials (Per-Right &amp; Field-Level Control)
                </Label>
                <p className="text-[11px] text-slate-500">
                  Use <strong>Grant</strong> to give a user extra rights, or <strong>Deny</strong> to block a right even if their Role allows it (e.g. allow <code>product.view</code> and deny <code>product.update</code> or <code>product.field.purchasePrice</code>).
                </p>

                <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
                  {rights.map((rt) => {
                    const isGranted = userCustomRightsDraft.includes(rt.key)
                    const isDenied = userDeniedRightsDraft.includes(rt.key)
                    const isEffective = userEffectivePreview.rights.includes(rt.key)

                    return (
                      <div
                        key={rt.key}
                        className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-slate-800">{rt.label}</span>
                            <Badge
                              className={
                                isEffective
                                  ? 'bg-emerald-100 text-emerald-800 text-[9px]'
                                  : 'bg-slate-200 text-slate-600 text-[9px]'
                              }
                            >
                              {isEffective ? 'Allowed' : 'Blocked'}
                            </Badge>
                          </div>
                          <span className="text-[10px] font-mono text-slate-400">{rt.key}</span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              if (isGranted) {
                                setUserCustomRightsDraft(userCustomRightsDraft.filter((k) => k !== rt.key))
                              } else {
                                setUserCustomRightsDraft([...userCustomRightsDraft, rt.key])
                                setUserDeniedRightsDraft(userDeniedRightsDraft.filter((k) => k !== rt.key))
                              }
                            }}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                              isGranted
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-400'
                            }`}
                          >
                            + Grant
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (isDenied) {
                                setUserDeniedRightsDraft(userDeniedRightsDraft.filter((k) => k !== rt.key))
                              } else {
                                setUserDeniedRightsDraft([...userDeniedRightsDraft, rt.key])
                                setUserCustomRightsDraft(userCustomRightsDraft.filter((k) => k !== rt.key))
                              }
                            }}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                              isDenied
                                ? 'bg-rose-600 text-white border-rose-600'
                                : 'bg-white text-slate-600 border-slate-200 hover:border-rose-400'
                            }`}
                          >
                            ✕ Deny
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: RIGHTS REGISTRY                                            */}
      {/* ================================================================= */}
      {activeTab === 'rights' && (
        <Card className="p-5 rounded-2xl border-slate-200 bg-white space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">System &amp; Custom Rights Registry</h2>
              <p className="text-xs text-slate-500">All action-level and field-level permission keys available in the platform.</p>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => setCreateRightOpen(true)}
              className="bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl"
            >
              <Plus className="h-3.5 w-3.5 mr-1" /> Create Custom Right
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Object.entries(rightsByModule).map(([mod, modRights]) => (
              <div key={mod} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5">
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">{mod}</h3>
                <div className="space-y-2">
                  {modRights.map((rt) => (
                    <div key={rt.id} className="p-2.5 rounded-lg bg-white border border-slate-200 flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-slate-900">{rt.label}</div>
                        <div className="text-[10px] font-mono text-sky-700">{rt.key}</div>
                        {rt.description && <p className="text-[11px] text-slate-500 mt-0.5">{rt.description}</p>}
                      </div>
                      {!rt.isSystem && (
                        <button
                          type="button"
                          onClick={async () => {
                            if (!confirm(`Delete custom right "${rt.key}"?`)) return
                            const res = await fetch(`/api/rbac?type=right&id=${encodeURIComponent(rt.id)}`, { method: 'DELETE' })
                            if (res.ok) {
                              toast.success('Right deleted')
                              fetchRbacData()
                            }
                          }}
                          className="text-slate-400 hover:text-rose-600 p-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* CREATE ROLE DIALOG */}
      <Dialog open={createRoleOpen} onOpenChange={setCreateRoleOpen}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">Create Dynamic Role</DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Define a new role (e.g. Inventory Clerk, Product Viewer, Finance Operator) and assign menus &amp; rights.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateRole} className="space-y-3 py-2">
            <div className="space-y-1">
              <Label className="text-xs font-bold">Role Key (Uppercase) *</Label>
              <Input
                placeholder="e.g. PRODUCT_VIEWER"
                value={newRoleName}
                onChange={(e) => setNewRoleName(e.target.value.toUpperCase())}
                required
                className="h-9 text-xs font-mono"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold">Display Name *</Label>
              <Input
                placeholder="e.g. Product Viewer (Read-Only)"
                value={newRoleLabel}
                onChange={(e) => setNewRoleLabel(e.target.value)}
                required
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold">Description</Label>
              <Textarea
                placeholder="Describe what this role can access..."
                value={newRoleDesc}
                onChange={(e) => setNewRoleDesc(e.target.value)}
                rows={2}
                className="text-xs"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setCreateRoleOpen(false)} className="text-xs">
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={saving} className="bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold">
                Create Role
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* CREATE RIGHT DIALOG */}
      <Dialog open={createRightOpen} onOpenChange={setCreateRightOpen}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">Create Custom Right</DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Add a new granular permission right key for roles or direct user assignments.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateRight} className="space-y-3 py-2">
            <div className="space-y-1">
              <Label className="text-xs font-bold">Right Key *</Label>
              <Input
                placeholder="e.g. product.export_csv"
                value={newRightKey}
                onChange={(e) => setNewRightKey(e.target.value.toLowerCase())}
                required
                className="h-9 text-xs font-mono"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold">Label *</Label>
              <Input
                placeholder="e.g. Export Products to CSV"
                value={newRightLabel}
                onChange={(e) => setNewRightLabel(e.target.value)}
                required
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold">Module *</Label>
              <select
                value={newRightModule}
                onChange={(e) => setNewRightModule(e.target.value)}
                className="w-full h-9 rounded-md border border-slate-200 px-3 text-xs"
              >
                <option value="products">products</option>
                <option value="orders">orders</option>
                <option value="catalog">catalog</option>
                <option value="marketing">marketing</option>
                <option value="users">users</option>
                <option value="cms">cms</option>
                <option value="config">config</option>
                <option value="custom">custom</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold">Description</Label>
              <Textarea
                placeholder="Explain what this right controls..."
                value={newRightDesc}
                onChange={(e) => setNewRightDesc(e.target.value)}
                rows={2}
                className="text-xs"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setCreateRightOpen(false)} className="text-xs">
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={saving} className="bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold">
                Create Right
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
