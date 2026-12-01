'use client'

import React, { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Store,
  MapPin,
  Clock,
  Phone,
  User,
  Sparkles,
  Building2,
  DollarSign,
  ShieldCheck,
  CheckCircle2,
  Eye,
  RefreshCw,
} from 'lucide-react'
import type { DeliveryHub, DeliveryLocation } from '@/lib/delivery'

function FieldInfo({ text }: { text: string }) {
  return (
    <span
      className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-emerald-50 text-emerald-600 hover:bg-emerald-100 cursor-pointer ml-1.5 transition text-[10px] font-bold"
      title={text}
    >
      i
    </span>
  )
}

const BD_DIVISIONS = [
  'Dhaka',
  'Chittagong',
  'Sylhet',
  'Rajshahi',
  'Khulna',
  'Barisal',
  'Rangpur',
  'Mymensingh',
  'Nationwide',
]

export interface DeliveryHubFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editingHub: DeliveryHub | null
  deliveryLocations: DeliveryLocation[]
  onSave: (hubData: Partial<DeliveryHub>) => Promise<void>
}

export function DeliveryHubFormModal({
  open,
  onOpenChange,
  editingHub,
  deliveryLocations,
  onSave,
}: DeliveryHubFormModalProps) {
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [locationName, setLocationName] = useState('')
  const [division, setDivision] = useState('Dhaka')
  const [address, setAddress] = useState('')
  const [phone, setPhone] = useState('')
  const [manager, setManager] = useState('')
  const [hours, setHours] = useState('9:00 AM - 8:30 PM (Sat - Thu)')
  const [fee, setFee] = useState('40')
  const [active, setActive] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (editingHub) {
      setName(editingHub.name || '')
      setCode(editingHub.code || '')
      setLocationName(editingHub.locationName || deliveryLocations[0]?.name || 'Dhaka Metro')
      setDivision(editingHub.division || 'Dhaka')
      setAddress(editingHub.address || '')
      setPhone(editingHub.phone || '')
      setManager(editingHub.managerName || '')
      setHours(editingHub.operatingHours || '9:00 AM - 8:30 PM (Sat - Thu)')
      setFee(String(editingHub.fee ?? 40))
      setActive(editingHub.active ?? true)
    } else {
      setName('')
      setCode(`HUB-${Date.now().toString(36).toUpperCase()}`)
      setLocationName(deliveryLocations[0]?.name || 'Dhaka Metro')
      setDivision('Dhaka')
      setAddress('')
      setPhone('+880 1711 000 000')
      setManager('')
      setHours('9:00 AM - 8:30 PM (Sat - Thu)')
      setFee('40')
      setActive(true)
    }
  }, [editingHub, open, deliveryLocations])

  const generateCode = () => {
    const slug = name
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .substring(0, 10)
    const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase()
    setCode(`HUB-${slug || 'BD'}-${randomSuffix}`)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !address.trim() || !phone.trim()) return

    setSaving(true)
    try {
      await onSave({
        id: editingHub?.id,
        name: name.trim(),
        code: (code.trim() || `HUB-${Date.now().toString(36)}`).toUpperCase(),
        locationName,
        division,
        address: address.trim(),
        phone: phone.trim(),
        managerName: manager.trim() || undefined,
        operatingHours: hours.trim(),
        fee: parseFloat(fee) || 0,
        active,
      })
      onOpenChange(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl bg-[#F8FAFC] p-0 overflow-hidden rounded-2xl border border-slate-200">
        <form onSubmit={handleSubmit} className="flex flex-col max-h-[90vh]">
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-emerald-800 to-teal-700 p-5 text-white">
            <DialogHeader>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-white/20 backdrop-blur-xs flex items-center justify-center text-white">
                  <Store className="h-4 w-4" />
                </div>
                <DialogTitle className="text-base sm:text-lg font-bold text-white">
                  {editingHub ? 'Edit Pickup Delivery Hub' : 'Add New Delivery Hub'}
                </DialogTitle>
              </div>
              <DialogDescription className="text-xs text-emerald-100 mt-1">
                Configure local pickup centers, operating schedules, express fulfillment fees, and coverage divisions.
              </DialogDescription>
            </DialogHeader>
          </div>

          {/* Form Body with Section Cards */}
          <div className="p-5 space-y-4 overflow-y-auto text-xs">
            {/* Card 1: Hub Identity */}
            <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-2xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-600" />
                  Hub Identification &amp; Coverage
                </span>
                <span className="text-[10px] bg-emerald-50 text-emerald-700 font-semibold px-2 py-0.5 rounded">
                  Required *
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <div className="flex items-center">
                    <Label className="text-xs font-bold text-slate-800">Hub Name *</Label>
                    <FieldInfo text="Official pickup center name shown to buyers at checkout (e.g. Banani Central Hub)." />
                  </div>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Banani Express Hub"
                    className="h-9 text-xs bg-white border-slate-200 rounded-xl focus-visible:ring-emerald-600"
                    required
                    autoFocus
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <Label className="text-xs font-bold text-slate-800">Hub Unique Code *</Label>
                      <FieldInfo text="Internal identifier used on dispatch manifests and order shipping labels." />
                    </div>
                    <button
                      type="button"
                      onClick={generateCode}
                      className="text-[10px] text-emerald-700 hover:underline flex items-center gap-1"
                    >
                      <RefreshCw className="h-2.5 w-2.5" /> Auto Code
                    </button>
                  </div>
                  <Input
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="HUB-DHK-BANANI"
                    className="h-9 text-xs font-mono uppercase bg-white border-slate-200 rounded-xl focus-visible:ring-emerald-600"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <div className="flex items-center">
                    <Label className="text-xs font-bold text-slate-800">Coverage Location</Label>
                    <FieldInfo text="Matches customer shipping district/city." />
                  </div>
                  <select
                    value={locationName}
                    onChange={(e) => setLocationName(e.target.value)}
                    className="w-full h-9 px-3 text-xs bg-white border border-slate-200 rounded-xl focus:ring-emerald-600"
                  >
                    {deliveryLocations.map((loc) => (
                      <option key={loc.id} value={loc.name}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center">
                    <Label className="text-xs font-bold text-slate-800">Division</Label>
                    <FieldInfo text="Primary administrative division." />
                  </div>
                  <select
                    value={division}
                    onChange={(e) => setDivision(e.target.value)}
                    className="w-full h-9 px-3 text-xs bg-white border border-slate-200 rounded-xl focus:ring-emerald-600"
                  >
                    {BD_DIVISIONS.map((div) => (
                      <option key={div} value={div}>
                        {div}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Card 2: Physical Pickup Center Details */}
            <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-2xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                  Address, Hours &amp; Pickup Fee
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex items-center">
                  <Label className="text-xs font-bold text-slate-800">Full Street Address &amp; Landmark *</Label>
                  <FieldInfo text="Accurate street address so buyers can easily locate the center." />
                </div>
                <Input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. House 14, Road 11, Block D, Beside City Bank, Banani"
                  className="h-9 text-xs bg-white border-slate-200 rounded-xl focus-visible:ring-emerald-600"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <div className="flex items-center">
                    <Label className="text-xs font-bold text-slate-800">Operating Schedule</Label>
                    <FieldInfo text="Daily customer collection hours." />
                  </div>
                  <Input
                    value={hours}
                    onChange={(e) => setHours(e.target.value)}
                    placeholder="9:00 AM - 8:30 PM (Sat - Thu)"
                    className="h-9 text-xs bg-white border-slate-200 rounded-xl focus-visible:ring-emerald-600"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center">
                    <Label className="text-xs font-bold text-slate-800">Pickup Convenience Fee (৳)</Label>
                    <FieldInfo text="Discounted shipping cost when customer collects item from this hub (typically ৳30 to ৳50)." />
                  </div>
                  <Input
                    type="number"
                    value={fee}
                    onChange={(e) => setFee(e.target.value)}
                    placeholder="40"
                    className="h-9 text-xs font-bold text-emerald-800 bg-white border-slate-200 rounded-xl focus-visible:ring-emerald-600"
                  />
                </div>
              </div>
            </div>

            {/* Card 3: Contact & Management */}
            <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-2xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-emerald-600" />
                  Hub Management &amp; Helpline
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <div className="flex items-center">
                    <Label className="text-xs font-bold text-slate-800">Direct Helpline Phone *</Label>
                    <FieldInfo text="Contact phone buyers can call when picking up parcels." />
                  </div>
                  <Input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+880 1711 000 111"
                    className="h-9 text-xs bg-white border-slate-200 rounded-xl focus-visible:ring-emerald-600"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center">
                    <Label className="text-xs font-bold text-slate-800">Hub Manager Name</Label>
                    <FieldInfo text="Person responsible for logistics at this pickup hub." />
                  </div>
                  <Input
                    value={manager}
                    onChange={(e) => setManager(e.target.value)}
                    placeholder="e.g. Mahfuzur Rahman"
                    className="h-9 text-xs bg-white border-slate-200 rounded-xl focus-visible:ring-emerald-600"
                  />
                </div>
              </div>

              {/* Status Switch */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <div>
                  <span className="font-bold text-slate-800 block">Hub Status</span>
                  <span className="text-[11px] text-slate-400">
                    Enable or temporarily pause parcel pickup at this center
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-bold ${active ? 'text-emerald-600' : 'text-slate-400'}`}>
                    {active ? 'Active & Open' : 'Inactive'}
                  </span>
                  <Switch checked={active} onCheckedChange={setActive} />
                </div>
              </div>
            </div>

            {/* Card 4: Customer Checkout Live Preview */}
            <div className="bg-gradient-to-r from-emerald-50 to-teal-50 rounded-xl p-4 border border-emerald-100 space-y-2">
              <div className="text-[11px] font-bold text-emerald-950 uppercase tracking-wider flex items-center gap-1.5">
                <Eye className="h-3.5 w-3.5 text-emerald-700" />
                Customer Checkout Preview
              </div>

              <div className="bg-white p-3.5 rounded-xl border border-emerald-200/80 shadow-2xs space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-md bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs">
                      🏢
                    </div>
                    <span className="font-bold text-slate-900">{name.trim() || 'Hub Name'}</span>
                    <span className="text-[10px] bg-slate-100 text-slate-700 font-mono px-1.5 py-0.5 rounded">
                      {code || 'HUB-CODE'}
                    </span>
                  </div>
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    ৳{fee || '40'} Pickup Fee
                  </span>
                </div>

                <p className="text-xs text-slate-600">{address.trim() || 'Street address landmark'}</p>
                <div className="flex items-center gap-4 text-[11px] text-slate-400 pt-1 border-t border-slate-100">
                  <span>🕒 {hours}</span>
                  <span>📞 {phone}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <DialogFooter className="bg-white p-4 border-t border-slate-200 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="text-xs h-9 px-4 rounded-xl border-slate-200"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving || !name.trim() || !address.trim() || !phone.trim()}
              className="text-xs h-9 px-5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-xs"
            >
              {saving ? 'Saving Hub...' : editingHub ? 'Update Delivery Hub' : 'Save Delivery Hub'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
