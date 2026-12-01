'use client'

import React, { useState, useEffect } from 'react'
import {
  FileText,
  Phone,
  Mail,
  MapPin,
  Clock,
  MessageCircle,
  ExternalLink,
  Save,
  CheckCircle2,
  Sparkles,
  Inbox,
  AlertCircle,
  Building,
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { useStore } from '@/lib/store'
import {
  DEFAULT_ABOUT_US_CONFIG,
  DEFAULT_CONTACT_US_CONFIG,
  type AboutUsConfig,
  type ContactUsConfig,
} from '@/lib/promo-config'

export function CmsAboutContactPanel() {
  const navigate = useStore((s) => s.navigate)
  const siteConfig = useStore((s) => s.siteConfig)
  const fetchSiteConfig = useStore((s) => s.fetchSiteConfig)

  const [activeTab, setActiveTab] = useState<'about' | 'contact' | 'inquiries'>('about')

  // About Us form state
  const [aboutConfig, setAboutConfig] = useState<AboutUsConfig>(
    siteConfig?.aboutUsConfig || DEFAULT_ABOUT_US_CONFIG
  )
  const [savingAbout, setSavingAbout] = useState(false)

  // Contact Us form state
  const [contactConfig, setContactConfig] = useState<ContactUsConfig>(
    siteConfig?.contactUsConfig || DEFAULT_CONTACT_US_CONFIG
  )
  const [savingContact, setSavingContact] = useState(false)

  // Inquiries state
  const [inquiries, setInquiries] = useState<any[]>([])
  const [loadingInquiries, setLoadingInquiries] = useState(false)

  useEffect(() => {
    if (siteConfig?.aboutUsConfig) setAboutConfig(siteConfig.aboutUsConfig)
    if (siteConfig?.contactUsConfig) setContactConfig(siteConfig.contactUsConfig)
  }, [siteConfig])

  const fetchInquiries = async () => {
    setLoadingInquiries(true)
    try {
      const res = await fetch('/api/contact')
      if (res.ok) {
        const data = await res.json()
        setInquiries(data.messages || [])
      }
    } catch {
      // ignore
    } finally {
      setLoadingInquiries(false)
    }
  }

  useEffect(() => {
    if (activeTab === 'inquiries') {
      fetchInquiries()
    }
  }, [activeTab])

  // Save About Us
  const handleSaveAbout = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingAbout(true)
    try {
      const res = await fetch('/api/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: 'about_us_config',
          value: aboutConfig,
        }),
      })
      if (res.ok) {
        toast.success('About Us content updated successfully!')
        await fetchSiteConfig(true)
      } else {
        toast.error('Failed to update About Us')
      }
    } catch {
      toast.error('Network error')
    } finally {
      setSavingAbout(false)
    }
  }

  // Save Contact Us
  const handleSaveContact = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingContact(true)
    try {
      const res = await fetch('/api/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: 'contact_us_config',
          value: contactConfig,
        }),
      })
      if (res.ok) {
        toast.success('Contact Us content updated successfully!')
        await fetchSiteConfig(true)
      } else {
        toast.error('Failed to update Contact Us')
      }
    } catch {
      toast.error('Network error')
    } finally {
      setSavingContact(false)
    }
  }

  // Mark inquiry as resolved
  const handleToggleInquiryStatus = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === 'RESOLVED' ? 'UNREAD' : 'RESOLVED'
    try {
      const res = await fetch('/api/contact', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: newStatus }),
      })
      if (res.ok) {
        toast.success(`Message marked as ${newStatus}`)
        setInquiries((prev) =>
          prev.map((m) => (m.id === id ? { ...m, status: newStatus } : m))
        )
      }
    } catch {
      toast.error('Failed to update status')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
            <Building className="h-5 w-5 text-[#0284C7]" />
            About Us &amp; Contact Us Page CMS
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Customize official company story, mission, customer helpline numbers, office locations, and review inquiries.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('about')}
            className={`px-3 py-1.5 rounded-lg transition ${
              activeTab === 'about' ? 'bg-white text-[#0284C7] shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            About Us Content
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('contact')}
            className={`px-3 py-1.5 rounded-lg transition ${
              activeTab === 'contact' ? 'bg-white text-[#0284C7] shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Contact Channels
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('inquiries')}
            className={`px-3 py-1.5 rounded-lg transition ${
              activeTab === 'inquiries' ? 'bg-white text-[#0284C7] shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Inquiries Log ({inquiries.length})
          </button>
        </div>
      </div>

      {/* Tab 1: About Us CMS */}
      {activeTab === 'about' && (
        <form onSubmit={handleSaveAbout} className="space-y-5">
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#0284C7]" />
                Main Headline &amp; Tagline
              </span>
              <button
                type="button"
                onClick={() => navigate({ name: 'about' })}
                className="text-xs text-[#0284C7] hover:underline flex items-center gap-1 font-semibold"
              >
                <span>View Public About Page</span>
                <ExternalLink className="h-3 w-3" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-800">Banner Title</Label>
                <Input
                  value={aboutConfig.title}
                  onChange={(e) => setAboutConfig({ ...aboutConfig, title: e.target.value })}
                  className="h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
                  required
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-800">Subtitle / Tagline</Label>
                <Textarea
                  value={aboutConfig.subtitle}
                  onChange={(e) => setAboutConfig({ ...aboutConfig, subtitle: e.target.value })}
                  rows={2}
                  className="text-xs bg-slate-50 border-slate-200 rounded-xl"
                  required
                />
              </div>
            </div>
          </div>

          {/* Mission & Vision */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-2 text-xs">
              <Label className="text-xs font-bold text-slate-900">Company Mission Statement</Label>
              <Textarea
                value={aboutConfig.mission}
                onChange={(e) => setAboutConfig({ ...aboutConfig, mission: e.target.value })}
                rows={3}
                className="text-xs bg-slate-50 border-slate-200 rounded-xl"
                required
              />
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-2 text-xs">
              <Label className="text-xs font-bold text-slate-900">Company Vision Statement</Label>
              <Textarea
                value={aboutConfig.vision}
                onChange={(e) => setAboutConfig({ ...aboutConfig, vision: e.target.value })}
                rows={3}
                className="text-xs bg-slate-50 border-slate-200 rounded-xl"
                required
              />
            </div>
          </div>

          {/* Our Story */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-3 text-xs">
            <Label className="text-xs font-bold text-slate-900">Our Story &amp; Brand Background</Label>
            <Textarea
              value={aboutConfig.story}
              onChange={(e) => setAboutConfig({ ...aboutConfig, story: e.target.value })}
              rows={4}
              className="text-xs bg-slate-50 border-slate-200 rounded-xl"
              required
            />
          </div>

          {/* Metrics / Key Stats Grid */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-4 text-xs">
            <div className="font-bold text-slate-900 border-b border-slate-100 pb-2">
              Key Metrics &amp; Counter Numbers
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {aboutConfig.stats.map((st, idx) => (
                <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                  <Input
                    value={st.value}
                    onChange={(e) => {
                      const updated = [...aboutConfig.stats]
                      updated[idx].value = e.target.value
                      setAboutConfig({ ...aboutConfig, stats: updated })
                    }}
                    placeholder="e.g. 150K+"
                    className="h-8 text-xs font-black text-[#0284C7] bg-white border-slate-200 rounded-lg"
                  />
                  <Input
                    value={st.label}
                    onChange={(e) => {
                      const updated = [...aboutConfig.stats]
                      updated[idx].label = e.target.value
                      setAboutConfig({ ...aboutConfig, stats: updated })
                    }}
                    placeholder="Label"
                    className="h-7 text-[11px] bg-white border-slate-200 rounded-lg text-slate-600"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={savingAbout}
              className="h-10 px-6 bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold text-xs rounded-xl shadow-xs"
            >
              <Save className="h-4 w-4 mr-2" />
              {savingAbout ? 'Saving About Us...' : 'Save About Us Content'}
            </Button>
          </div>
        </form>
      )}

      {/* Tab 2: Contact Us CMS */}
      {activeTab === 'contact' && (
        <form onSubmit={handleSaveContact} className="space-y-5">
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Phone className="h-4 w-4 text-[#0284C7]" />
                Customer Support Helplines &amp; Numbers
              </span>
              <button
                type="button"
                onClick={() => navigate({ name: 'contact' })}
                className="text-xs text-[#0284C7] hover:underline flex items-center gap-1 font-semibold"
              >
                <span>View Public Contact Page</span>
                <ExternalLink className="h-3 w-3" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-800">Primary Customer Helpline *</Label>
                <Input
                  value={contactConfig.helpline}
                  onChange={(e) => setContactConfig({ ...contactConfig, helpline: e.target.value })}
                  className="h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
                  required
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-800">WhatsApp Live Chat Number *</Label>
                <Input
                  value={contactConfig.whatsapp}
                  onChange={(e) => setContactConfig({ ...contactConfig, whatsapp: e.target.value })}
                  className="h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
                  required
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-800">Emergency / Backup Phone</Label>
                <Input
                  value={contactConfig.emergencyPhone}
                  onChange={(e) => setContactConfig({ ...contactConfig, emergencyPhone: e.target.value })}
                  className="h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2">
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-800">Customer Support Email *</Label>
                <Input
                  type="email"
                  value={contactConfig.emailSupport}
                  onChange={(e) => setContactConfig({ ...contactConfig, emailSupport: e.target.value })}
                  className="h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
                  required
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-800">Merchant / Seller Support Email</Label>
                <Input
                  type="email"
                  value={contactConfig.emailVendor}
                  onChange={(e) => setContactConfig({ ...contactConfig, emailVendor: e.target.value })}
                  className="h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
                />
              </div>
            </div>
          </div>

          {/* Physical Address & Schedule */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-4 text-xs">
            <div className="font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
              <MapPin className="h-4 w-4 text-emerald-600" />
              Head Office &amp; Business Hours
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-800">Headquarters Physical Address *</Label>
                <Textarea
                  value={contactConfig.headOfficeAddress}
                  onChange={(e) => setContactConfig({ ...contactConfig, headOfficeAddress: e.target.value })}
                  rows={2}
                  className="text-xs bg-slate-50 border-slate-200 rounded-xl"
                  required
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-800">Operating Schedule &amp; Support Hours</Label>
                <Input
                  value={contactConfig.businessHours}
                  onChange={(e) => setContactConfig({ ...contactConfig, businessHours: e.target.value })}
                  className="h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={savingContact}
              className="h-10 px-6 bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold text-xs rounded-xl shadow-xs"
            >
              <Save className="h-4 w-4 mr-2" />
              {savingContact ? 'Saving Channels...' : 'Save Contact Us Settings'}
            </Button>
          </div>
        </form>
      )}

      {/* Tab 3: Inquiries Log */}
      {activeTab === 'inquiries' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Inbox className="h-4 w-4 text-[#0284C7]" />
              <h3 className="text-sm font-bold text-slate-900">Customer Support Inquiries Log</h3>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={fetchInquiries}
              disabled={loadingInquiries}
              className="text-xs h-8"
            >
              Refresh
            </Button>
          </div>

          {loadingInquiries ? (
            <p className="text-xs text-slate-400 italic py-6 text-center">Loading inquiries...</p>
          ) : inquiries.length === 0 ? (
            <div className="text-center py-10 space-y-2">
              <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto" />
              <h4 className="font-bold text-slate-800 text-sm">Inbox Zero!</h4>
              <p className="text-xs text-slate-400">No pending customer messages or inquiries.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {inquiries.map((inq) => {
                const dateStr = new Date(inq.createdAt).toLocaleDateString([], {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })
                const isResolved = inq.status === 'RESOLVED'

                return (
                  <div key={inq.id} className="py-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">{inq.name}</span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            isResolved
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {inq.status}
                        </span>
                        <span className="text-[11px] text-slate-400">{dateStr}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        {inq.phone && (
                          <a
                            href={`tel:${inq.phone}`}
                            className="text-[#0284C7] hover:underline font-semibold"
                          >
                            📞 {inq.phone}
                          </a>
                        )}
                        {inq.email && (
                          <a
                            href={`mailto:${inq.email}`}
                            className="text-slate-600 hover:underline"
                          >
                            ✉️ {inq.email}
                          </a>
                        )}
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleToggleInquiryStatus(inq.id, inq.status)}
                          className="h-7 text-[11px] ml-2"
                        >
                          {isResolved ? 'Mark as Unread' : 'Mark Resolved'}
                        </Button>
                      </div>
                    </div>

                    <div className="font-semibold text-slate-800">{inq.subject || 'General Inquiry'}</div>
                    <p className="text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100 whitespace-pre-wrap leading-relaxed">
                      {inq.message}
                    </p>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

