'use client'

import React, { useEffect, useState } from 'react'
import { Edit, Plus, ShieldCheck, Trash2, UserPlus, Users } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { STORE_ROLE_MENUS, type StoreStaffRole } from '@/lib/store-staff'
import { useStore } from '@/lib/store'

interface StaffMember {
  id: string
  name: string
  phone: string
  email: string | null
  storeRole: StoreStaffRole | string
  menus: string[]
  phoneVerified: boolean
  createdAt: string
}

const AVAILABLE_STAFF_MENUS: { id: string; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'pos', label: 'POS Terminal' },
  { id: 'orders', label: 'Orders' },
  { id: 'products', label: 'Products' },
  { id: 'inventory', label: 'Inventory' },
  { id: 'coupons', label: 'Coupons' },
  { id: 'profile', label: 'Profile' },
]

export function StoreStaffPanel() {
  const user = useStore((s) => s.user)
  const [staff, setStaff] = useState<StaffMember[]>([])
  const [storeName, setStoreName] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<StaffMember | null>(null)
  const [saving, setSaving] = useState(false)

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [storeRole, setStoreRole] = useState<StoreStaffRole>('CASHIER')
  const [menus, setMenus] = useState<string[]>(STORE_ROLE_MENUS.CASHIER)

  const [deleteTarget, setDeleteTarget] = useState<StaffMember | null>(null)
  const [deleting, setDeleting] = useState(false)

  const isEmployee = Boolean(user?.storeOwnerId)

  const fetchStaff = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/store/staff')
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        setStaff(data.staff || [])
        setStoreName(data.storeName || null)
      }
    } catch {
      toast.error('Failed to load store staff')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!isEmployee) {
      fetchStaff()
    } else {
      setLoading(false)
    }
  }, [isEmployee])

  const openCreate = () => {
    setEditing(null)
    setName('')
    setPhone('')
    setEmail('')
    setPassword('')
    setStoreRole('CASHIER')
    setMenus([...STORE_ROLE_MENUS.CASHIER])
    setModalOpen(true)
  }

  const openEdit = (member: StaffMember) => {
    const roleVal: StoreStaffRole = member.storeRole === 'MANAGER' ? 'MANAGER' : 'CASHIER'
    setEditing(member)
    setName(member.name)
    setPhone(member.phone)
    setEmail(member.email || '')
    setPassword('')
    setStoreRole(roleVal)
    setMenus(member.menus.length > 0 ? member.menus : [...STORE_ROLE_MENUS[roleVal]])
    setModalOpen(true)
  }

  const handleRoleChange = (nextRole: StoreStaffRole) => {
    setStoreRole(nextRole)
    setMenus([...STORE_ROLE_MENUS[nextRole]])
  }

  const toggleMenu = (menuId: string) => {
    setMenus((prev) =>
      prev.includes(menuId) ? prev.filter((m) => m !== menuId) : [...prev, menuId]
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || name.trim().length < 2) {
      toast.error('Name must be at least 2 characters')
      return
    }
    if (!phone.trim() || phone.trim().length < 10) {
      toast.error('Valid phone number is required')
      return
    }
    if (!editing && password.length < 6) {
      toast.error('Password must be at least 6 characters')
      return
    }
    if (menus.length === 0) {
      toast.error('Select at least one permission/menu for this employee')
      return
    }

    setSaving(true)
    try {
      const payload: Record<string, unknown> = {
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || null,
        storeRole,
        menus,
      }
      if (editing) {
        payload.id = editing.id
        if (password.trim()) payload.password = password
      } else {
        payload.password = password
      }

      const res = await fetch('/api/store/staff', {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Failed to save employee')

      toast.success(editing ? `Updated ${name.trim()}` : `Added ${name.trim()} to your store`)
      setModalOpen(false)
      await fetchStaff()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save employee')
    } finally {
      setSaving(false)
    }
  }

  const confirmRemove = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/store/staff?id=${deleteTarget.id}`, {
        method: 'DELETE',
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Failed to remove employee')
      }
      toast.success(`${deleteTarget.name} removed from store staff`)
      setDeleteTarget(null)
      await fetchStaff()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to remove employee')
    } finally {
      setDeleting(false)
    }
  }

  if (isEmployee) {
    return (
      <Card className="p-6 bg-white border border-gray-200 shadow-xs text-center space-y-2">
        <ShieldCheck className="h-8 w-8 text-sky-600 mx-auto" />
        <h2 className="font-bold text-base text-gray-900">Store Team Access</h2>
        <p className="text-xs text-gray-500 max-w-md mx-auto">
          You are signed in as a store employee ({user?.storeRole || 'STAFF'}). Only the store owner can add or remove team members.
        </p>
      </Card>
    )
  }

  return (
    <>
      <Card className="p-5 bg-white border border-gray-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
          <div>
            <h2 className="font-bold text-base text-gray-900 flex items-center gap-2">
              <Users className="h-5 w-5 text-sky-600" />
              Store Staff &amp; Team ({staff.length})
            </h2>
            <p className="text-xs text-gray-500">
              {storeName ? `${storeName} — ` : ''}
              Add employees (Cashier, Manager) who share your store&apos;s products, POS, and orders.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={openCreate}
            className="bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs h-8 self-start sm:self-auto"
          >
            <Plus className="h-3.5 w-3.5 mr-1" /> Add Employee
          </Button>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Store Role</TableHead>
                <TableHead>Access</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {staff.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="font-semibold text-xs text-gray-900">
                    {m.name}
                  </TableCell>
                  <TableCell className="text-xs font-mono">{m.phone}</TableCell>
                  <TableCell className="text-xs text-gray-600">{m.email || '—'}</TableCell>
                  <TableCell>
                    <Badge
                      className={`text-[10px] ${
                        m.storeRole === 'MANAGER'
                          ? 'bg-sky-100 text-sky-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {m.storeRole}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {m.menus.map((menu) => (
                        <Badge key={menu} variant="secondary" className="text-[10px]">
                          {menu}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1.5">
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        onClick={() => openEdit(m)}
                        className="h-7 w-7 text-sky-600 hover:bg-sky-50"
                      >
                        <Edit className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        onClick={() => setDeleteTarget(m)}
                        className="h-7 w-7 text-red-500 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!loading && staff.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-xs text-gray-400">
                    No employees added yet. Click <strong>Add Employee</strong> to create a cashier or manager login.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <UserPlus className="h-4 w-4 text-sky-600" />
              {editing ? `Edit Employee: ${editing.name}` : 'Add Store Employee'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Employees sign in with their own phone &amp; password and share your store&apos;s inventory.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Full Name *</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Employee name"
                  required
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Phone *</Label>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017..."
                  required
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Email (optional)</Label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="staff@shop.com"
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">
                  {editing ? 'New Password (optional)' : 'Password *'}
                </Label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={editing ? 'Leave blank to keep' : 'Min 6 characters'}
                  required={!editing}
                  className="h-9 text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Store Role Preset</Label>
              <div className="grid grid-cols-2 gap-2">
                {(['CASHIER', 'MANAGER'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleRoleChange(r)}
                    className={`p-2.5 rounded-lg border text-left transition cursor-pointer ${
                      storeRole === r
                        ? 'border-sky-600 bg-sky-50 text-sky-900'
                        : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <div className="text-xs font-bold">{r}</div>
                    <div className="text-[10px] text-gray-500">
                      {r === 'CASHIER'
                        ? 'POS Terminal & Orders'
                        : 'Products, Inventory, POS & Orders'}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Allowed Dashboard Menus</Label>
              <div className="flex flex-wrap gap-1.5">
                {AVAILABLE_STAFF_MENUS.map((m) => {
                  const active = menus.includes(m.id)
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleMenu(m.id)}
                      className={`px-2.5 py-1 rounded-full text-xs font-medium border transition cursor-pointer ${
                        active
                          ? 'bg-sky-600 border-sky-600 text-white'
                          : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      {m.label}
                    </button>
                  )
                })}
              </div>
            </div>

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
                {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Employee'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Remove Store Employee"
        description={
          <>
            Remove <strong>{deleteTarget?.name}</strong> from your store team? They will no longer be able to access your store&apos;s POS, products, or orders.
          </>
        }
        confirmLabel="Remove Employee"
        variant="danger"
        loading={deleting}
        onConfirm={confirmRemove}
      />
    </>
  )
}
