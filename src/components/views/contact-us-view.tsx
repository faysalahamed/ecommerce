'use client'

import React, { useState } from 'react'
import { useStore } from '@/lib/store'
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  MessageCircle,
  Send,
  Building,
  CheckCircle2,
  ChevronRight,
  Headphones,
  Sparkles,
  Loader2,
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { BRAND } from '@/lib/brand'
import { DEFAULT_CONTACT_US_CONFIG } from '@/lib/promo-config'

export function ContactUsView() {
  const navigate = useStore((s) => s.navigate)
  const siteConfig = useStore((s) => s.siteConfig)
  const config = siteConfig?.contactUsConfig || DEFAULT_CONTACT_US_CONFIG

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      toast.error('Please enter your full name')
      return
    }
    if (!message.trim()) {
      toast.error('Please write your message')
      return
    }
    if (!email.trim() && !phone.trim()) {
      toast.error('Please provide an email or phone number so we can respond')
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, subject, message }),
      })
      const data = await res.json()

      if (res.ok && data.success) {
        toast.success(data.message || 'Your inquiry was sent successfully!')
        setSubmitted(true)
        setName('')
        setEmail('')
        setPhone('')
        setSubject('')
        setMessage('')
      } else {
        toast.error(data.error || 'Failed to submit inquiry')
      }
    } catch {
      toast.error('Network error. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50/60 pb-20">
      {/* Breadcrumb Navigation */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-[1240px] mx-auto px-4 py-2.5 text-xs text-slate-500 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => navigate({ name: 'home' })}
            className="hover:text-[#0284C7] transition"
          >
            Home
          </button>
          <ChevronRight className="h-3 w-3 text-slate-400" />
          <span className="text-slate-800 font-semibold">Contact Us</span>
        </div>
      </div>

      {/* Hero Banner Section */}
      <div className="relative bg-gradient-to-br from-[#075985] via-[#0284C7] to-[#38BDF8] text-white py-14 sm:py-18 px-4 overflow-hidden shadow-sm">
        <div className="max-w-[1188px] mx-auto relative z-10 text-center space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/15 backdrop-blur-md text-white border border-white/20 uppercase tracking-wider">
            <Headphones className="h-3.5 w-3.5 text-cyan-200" /> 24/7 Customer Support
          </span>
          <h1 className="text-2xl sm:text-4xl font-black max-w-2xl mx-auto tracking-tight drop-shadow-xs">
            We&apos;re Here to Help You
          </h1>
          <p className="text-xs sm:text-sm text-sky-100 max-w-xl mx-auto leading-relaxed">
            Have questions about an order, delivery, return, or becoming a verified merchant? Reach out to our dedicated support team anytime.
          </p>
        </div>
      </div>

      <div className="max-w-[1188px] mx-auto px-4 -mt-8 relative z-20 space-y-10">
        {/* 4 Quick Contact Channels */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {/* Helpline */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-md hover:shadow-lg transition space-y-2">
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-[#0284C7] flex items-center justify-center">
              <Phone className="h-5 w-5" />
            </div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Customer Helpline</div>
            <a
              href={`tel:${config.helpline.replace(/\s+/g, '')}`}
              className="text-sm font-black text-slate-900 hover:text-[#0284C7] transition block truncate"
            >
              {config.helpline}
            </a>
            <p className="text-[11px] text-slate-500">24 Hours / 7 Days a week</p>
          </div>

          {/* WhatsApp */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-md hover:shadow-lg transition space-y-2">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <MessageCircle className="h-5 w-5" />
            </div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">WhatsApp Live Chat</div>
            <a
              href={`https://wa.me/${config.whatsapp.replace(/[^0-9]/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-black text-slate-900 hover:text-emerald-600 transition block truncate"
            >
              {config.whatsapp}
            </a>
            <p className="text-[11px] text-slate-500">Instant messaging assistance</p>
          </div>

          {/* Email Support */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-md hover:shadow-lg transition space-y-2">
            <div className="w-10 h-10 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center">
              <Mail className="h-5 w-5" />
            </div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Official Email</div>
            <a
              href={`mailto:${config.emailSupport}`}
              className="text-sm font-black text-slate-900 hover:text-cyan-600 transition block truncate"
            >
              {config.emailSupport}
            </a>
            <p className="text-[11px] text-slate-500">Reply within 2 to 4 business hours</p>
          </div>

          {/* Head Office */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-md hover:shadow-lg transition space-y-2">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <MapPin className="h-5 w-5" />
            </div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Headquarters</div>
            <div className="text-xs font-bold text-slate-800 line-clamp-2 leading-relaxed">
              {config.headOfficeAddress}
            </div>
            <p className="text-[11px] text-slate-500">{config.businessHours}</p>
          </div>
        </div>

        {/* Form & Office Information Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Contact Form (Col 7) */}
          <div className="lg:col-span-7 bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-5">
            <div className="space-y-1 border-b border-slate-100 pb-4">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">Send an Inquiry or Feedback</h2>
              <p className="text-xs text-slate-500">
                Fill in the form below and our dedicated customer representative will contact you promptly.
              </p>
            </div>

            {submitted && (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-3 text-xs text-emerald-800 animate-in fade-in">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                <div>
                  <strong className="block font-bold">Thank you for contacting {BRAND.name}!</strong>
                  Your inquiry has been logged into our support queue. We will get back to you shortly.
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="contactName" className="text-xs font-bold text-slate-800">
                    Your Name *
                  </Label>
                  <Input
                    id="contactName"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Tanvir Hasan"
                    required
                    className="h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="contactPhone" className="text-xs font-bold text-slate-800">
                    Phone Number
                  </Label>
                  <Input
                    id="contactPhone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="contactEmail" className="text-xs font-bold text-slate-800">
                    Email Address
                  </Label>
                  <Input
                    id="contactEmail"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tanvir@example.com"
                    className="h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="contactSubject" className="text-xs font-bold text-slate-800">
                    Inquiry Subject
                  </Label>
                  <Input
                    id="contactSubject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. Order Tracking, Seller Registration"
                    className="h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="contactMessage" className="text-xs font-bold text-slate-800">
                  Message / Details *
                </Label>
                <Textarea
                  id="contactMessage"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your inquiry, order number, or question in detail..."
                  rows={5}
                  required
                  className="text-xs bg-slate-50 border-slate-200 rounded-xl resize-y"
                />
              </div>

              <Button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto h-10 px-8 bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold text-xs rounded-xl shadow-xs"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Sending...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" /> Submit Inquiry
                  </>
                )}
              </Button>
            </form>
          </div>

          {/* Right: Branch Offices & Hubs (Col 5) */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Building className="h-5 w-5 text-[#0284C7]" />
                <h3 className="text-sm font-bold text-slate-900">Regional Delivery Hubs &amp; Offices</h3>
              </div>

              <div className="space-y-3">
                {config.branchOffices.map((branch, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 space-y-1 text-xs"
                  >
                    <div className="font-bold text-slate-900 flex items-center justify-between">
                      <span>{branch.city}</span>
                      <span className="text-[10px] bg-sky-100 text-sky-800 font-semibold px-2 py-0.5 rounded-full">
                        Active Hub
                      </span>
                    </div>
                    <p className="text-slate-600">{branch.address}</p>
                    <p className="text-sky-700 font-semibold pt-1">📞 {branch.phone}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Merchant / Vendor Support Box */}
            <div className="bg-gradient-to-r from-sky-50 to-cyan-50 rounded-2xl p-5 border border-sky-100 space-y-2 text-xs">
              <h4 className="font-bold text-sky-950 flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-[#0284C7]" />
                Want to sell on {BRAND.name}?
              </h4>
              <p className="text-slate-600 leading-relaxed">
                Connect your business with millions of buyers nationwide. Register in less than 5 minutes.
              </p>
              <div className="pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => navigate({ name: 'register' })}
                  className="bg-white text-[#0284C7] border-sky-300 hover:bg-sky-50 font-bold text-xs h-8"
                >
                  Become a Seller →
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

