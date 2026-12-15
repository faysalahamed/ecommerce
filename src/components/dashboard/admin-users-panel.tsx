'use client'

import React, { useMemo, useState } from 'react'
import { Edit, Plus, Search, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { UserFE } from '@/lib/store'

interface AdminUsersPanelProps {
  users: UserFE[]
  onRefresh: () => void | Promise<void>
}

interface UserFormState {
  name: string
  phone: string
  email: string
  password: string
  role: 'CUSTOMER' | 'RETAILER' | 'ORDER_MANAGER' | 'ADMIN'
  phoneVerified: boolean
  address: string
  dateOfBirth: string
  maritalStatus: string
  marriageDay: string
  occupation: string
  storeName: string
}

const EMPTY_FORM: UserFormState = {
  name: '',
  phone: '',
  email: '',
  password: '',
  role: 'CUSTOMER',
  phoneVerified: true,
  address: '',
  dateOfBirth: '',
  maritalStatus: '',
  marriageDay: '',
  occupation: '',
  storeName: '',
}

function toDateInputValue(val?: string | Date | null): string {
  if (!val) return ''
  const str = typeof val === 'string' ? val : val.toISOString()
  return str.slice(0, 10)
}

export function AdminUsersPanel({ users, onRefresh }: AdminUsersPanelProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<UserFE | null>(null)
  const [form, setForm] = useState<UserFormState>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return users
    return users.filter(
      (u) =>
        u.name?.toLowerCase().includes(q) ||
        u.phone?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.role?.toLowerCase().includes(q) ||
        u.occupation?.toLowerCase().includes(q)
    )
  }, [users, searchQuery])

  const openCreateModal = () => {
    setEditingUser(null)
    setForm({ ...EMPTY_FORM })
    setModalOpen(true)
  }

  const openEditModal = (u: UserFE) => {
    setEditingUser(u)
    setForm({
      name: u.name || '',
      phone: u.phone || '',
      email: u.email || '',
      password: '',
      role: (['CUSTOMER', 'RETAILER', 'ORDER_MANAGER', 'ADMIN'].includes(u.role)
        ? u.role
        : 'CUSTOMER') as UserFormState['role'],
      phoneVerified: Boolean(u.phoneVerified),
      address: u.address || '',
      dateOfBirth: toDateInputValue(u.dateOfBirth),
      maritalStatus: u.maritalStatus || '',
      marriageDay: toDateInputValue(u.marriageDay),
      occupation: u.occupation || '',
      storeName: u.storeName || '',
    })
    setModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim() || form.name.trim().length < 2) {
      toast.error('Name must be at least 2 characters')
      return
    }
    if (!form.phone.trim() || form.phone.trim().length < 10) {
      toast.error('Valid phone number is required')
      return
    }
    if (!editingUser && form.password.length < 6) {
      toast.error('Password must be at least 6 characters')
      return
    }
    if (editingUser && form.password && form.password.length < 6) {
      toast.error('New password must be at least 6 characters')
      return
    }

    setSaving(true)
    try {
      const payload: Record<string, unknown> = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || null,
        role: form.role,
        phoneVerified: form.phoneVerified,
        address: form.address.trim() || null,
        dateOfBirth: form.dateOfBirth || null,
        maritalStatus: form.maritalStatus || null,
        marriageDay: form.marriageDay || null,
        occupation: form.occupation.trim() || null,
        storeName: form.storeName.trim() || null,
      }

      if (editingUser) {
        payload.userId = editingUser.id
        if (form.password.trim()) {
          payload.password = form.password
        }
      } else {
        payload.password = form.password
      }

      const res = await fetch('/api/admin/users', {
        method: editingUser ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save user')
      }

      toast.success(
        editingUser ? `Updated user ${form.name.trim()}` : `Created user ${form.name.trim()}`
      )
      setModalOpen(false)
      await onRefresh()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save user')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Card className="p-5 bg-white border border-gray-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
          <div>
            <h2 className="font-bold text-base text-gray-900">
              User Management ({users.length})
            </h2>
            <p className="text-xs text-gray-500">
              Create, update, and manage registered customers, sellers, and administrators
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-gray-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, phone, email..."
                className="pl-8 h-8 w-52 text-xs"
              />
            </div>
            <Button
              type="button"
              size="sm"
              onClick={openCreateModal}
              className="bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs h-8 shrink-0"
            >
              <Plus className="h-3.5 w-3.5 mr-1" /> Create User
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Verified</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>DOB</TableHead>
                <TableHead>Marital Status</TableHead>
                <TableHead>Marriage Day</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Registered</TableHead>
                <TableHead>Change Role</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-semibold text-xs text-gray-900">
                    <div>{u.name}</div>
                    {u.occupation && (
                      <div className="text-[10px] font-normal text-gray-500">
                        {u.occupation}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-xs font-mono">{u.phone || '—'}</TableCell>
                  <TableCell>
                    {u.phoneVerified ? (
                      <Badge className="bg-green-100 text-green-800 text-[10px]">
                        Verified
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="text-[10px]">
                        Unverified
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-xs">{u.email || '—'}</TableCell>
                  <TableCell className="text-xs text-gray-600 whitespace-nowrap">
                    {u.dateOfBirth ? new Date(u.dateOfBirth).toLocaleDateString() : '—'}
                  </TableCell>
                  <TableCell className="text-xs text-gray-600 capitalize">
                    {u.maritalStatus ? u.maritalStatus.toLowerCase() : '—'}
                  </TableCell>
                  <TableCell className="text-xs text-gray-600 whitespace-nowrap">
                    {u.marriageDay ? new Date(u.marriageDay).toLocaleDateString() : '—'}
                  </TableCell>
                  <TableCell>
                    <Badge
                      className={`text-[10px] ${
                        u.role === 'ADMIN'
                          ? 'bg-purple-100 text-purple-800'
                          : u.role === 'RETAILER'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {u.role}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-gray-400">
                    {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                  </TableCell>
                  <TableCell>
                    <Select
                      value={u.role}
                      onValueChange={async (v) => {
                        const res = await fetch('/api/admin/users', {
                          method: 'PUT',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ userId: u.id, role: v }),
                        })
                        if (res.ok) {
                          toast.success(`Role updated for ${u.name}`)
                          onRefresh()
                        } else {
                          const err = await res.json().catch(() => ({}))
                          toast.error(err.error || 'Failed to update role')
                        }
                      }}
                    >
                      <SelectTrigger className="w-28 h-7 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="CUSTOMER">Customer</SelectItem>
                        <SelectItem value="RETAILER">Retailer</SelectItem>
                        <SelectItem value="ORDER_MANAGER">Order Manager</SelectItem>
                        <SelectItem value="ADMIN">Admin</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      onClick={() => openEditModal(u)}
                      title={`Edit ${u.name}`}
                      className="h-7 w-7 text-sky-600 hover:bg-sky-50"
                    >
                      <Edit className="h-3.5 w-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {filteredUsers.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={11}
                    className="text-center py-8 text-xs text-gray-400"
                  >
                    No users match your search.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <UserPlus className="h-4 w-4 text-sky-600" />
              {editingUser ? `Edit User: ${editingUser.name}` : 'Create New User'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {editingUser
                ? 'Update account details, role, or personal profile fields.'
                : 'Create a new account with role and profile details.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Full Name *</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Full name"
                  required
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Phone Number *</Label>
                <Input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="e.g. 01712345678"
                  required
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Email</Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="name@example.com"
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">
                  {editingUser ? 'New Password (optional)' : 'Password *'}
                </Label>
                <Input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder={editingUser ? 'Leave blank to keep current' : 'Min 6 characters'}
                  required={!editingUser}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Role</Label>
                <select
                  value={form.role}
                  onChange={(e) =>
                    setForm({ ...form, role: e.target.value as UserFormState['role'] })
                  }
                  className="w-full h-9 rounded-md border border-input bg-white px-3 text-xs"
                >
                  <option value="CUSTOMER">Customer</option>
                  <option value="RETAILER">Retailer</option>
                  <option value="ORDER_MANAGER">Order Manager</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Store Name</Label>
                <Input
                  value={form.storeName}
                  onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                  placeholder="For retailers (optional)"
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Date of Birth</Label>
                <Input
                  type="date"
                  value={form.dateOfBirth}
                  onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Occupation</Label>
                <Input
                  value={form.occupation}
                  onChange={(e) => setForm({ ...form, occupation: e.target.value })}
                  placeholder="e.g. Engineer, Business"
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Marital Status</Label>
                <select
                  value={form.maritalStatus}
                  onChange={(e) => setForm({ ...form, maritalStatus: e.target.value })}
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
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Marriage Day</Label>
                <Input
                  type="date"
                  value={form.marriageDay}
                  onChange={(e) => setForm({ ...form, marriageDay: e.target.value })}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label className="text-xs font-semibold">Address</Label>
                <Input
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="Street, area, city"
                  className="h-9 text-xs"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-gray-700 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={form.phoneVerified}
                onChange={(e) => setForm({ ...form, phoneVerified: e.target.checked })}
                className="rounded border-gray-300 text-sky-600 focus:ring-sky-500"
              />
              Phone Verified
            </label>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setModalOpen(false)}
                disabled={saving}
                className="h-8 text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={saving}
                className="h-8 text-xs bg-sky-600 hover:bg-sky-700 text-white font-bold"
              >
                {saving
                  ? 'Saving...'
                  : editingUser
                    ? 'Save Changes'
                    : 'Create User'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
