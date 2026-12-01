'use client'

import { useState } from 'react'
import { useStore } from '@/lib/store'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import {
  PhoneCall,
  MessageCircle,
  Mail,
  Clock,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  RotateCcw,
  Headphones,
  X,
} from 'lucide-react'
import { BRAND } from '@/lib/brand'
import { DEFAULT_CUSTOMER_CARE_CONFIG } from '@/lib/promo-config'

export function CustomerCareModal() {
  const { helpModalOpen, setHelpModalOpen, siteConfig } = useStore()
  const [expandedFaq, setExpandedFaq] = useState<number | null>(0)

  const care = siteConfig?.customerCareConfig || DEFAULT_CUSTOMER_CARE_CONFIG
  const topbar = siteConfig?.topbarConfig

  const helpline = care.helpline || topbar?.contactPhone || BRAND.contactPhone
  const whatsapp = care.whatsapp || '+8801700000000'
  const email = care.email || `support@${BRAND.name.toLowerCase()}.com.bd`
  const operatingHours = care.operatingHours || '24/7 Available (Everyday)'
  const faqs = care.faqs && care.faqs.length > 0 ? care.faqs : DEFAULT_CUSTOMER_CARE_CONFIG.faqs

  const handleClose = () => setHelpModalOpen(false)

  const toggleFaq = (index: number) => {
    setExpandedFaq(expandedFaq === index ? null : index)
  }

  return (
    <Dialog open={helpModalOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-xl p-0 overflow-hidden rounded-2xl border-[#E2E8F0] shadow-2xl">
        {/* Header Banner */}
        <div className="bg-[#0284C7] text-white p-5 sm:p-6 relative">
          <button
            onClick={handleClose}
            className="absolute top-4 right-4 p-1 rounded-full bg-white/10 hover:bg-white/20 transition text-white"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
              <Headphones className="h-5 w-5 text-sky-100" />
            </div>
            <div>
              <DialogTitle className="text-lg sm:text-xl font-black text-white tracking-tight">
                Help &amp; Customer Care
              </DialogTitle>
              <p className="text-xs text-sky-100 mt-0.5">
                We are here to assist you with orders, returns, and payments
              </p>
            </div>
          </div>

          <div className="mt-3.5 inline-flex items-center gap-1.5 px-3 py-1 bg-white/15 backdrop-blur rounded-full text-[11px] font-semibold text-sky-50">
            <Clock className="h-3.5 w-3.5" />
            <span>Operating Hours: {operatingHours}</span>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 max-h-[75vh] overflow-y-auto space-y-6 bg-slate-50/50">
          {/* Quick Contact Action Channels */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {/* Phone Call */}
            <a
              href={`tel:${helpline.replace(/\s+/g, '')}`}
              className="p-3.5 bg-white rounded-xl border border-slate-200 hover:border-sky-300 hover:shadow-xs transition flex flex-col items-center text-center group"
            >
              <div className="w-9 h-9 rounded-full bg-sky-50 text-[#0284C7] flex items-center justify-center group-hover:scale-105 transition-transform">
                <PhoneCall className="h-4.5 w-4.5" />
              </div>
              <span className="text-xs font-bold text-slate-800 mt-2">Helpline</span>
              <span className="text-[11px] text-slate-500 font-mono mt-0.5">{helpline}</span>
            </a>

            {/* WhatsApp Support */}
            <a
              href={`https://wa.me/${whatsapp.replace(/[^0-9]/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="p-3.5 bg-white rounded-xl border border-slate-200 hover:border-emerald-300 hover:shadow-xs transition flex flex-col items-center text-center group"
            >
              <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                <MessageCircle className="h-4.5 w-4.5" />
              </div>
              <span className="text-xs font-bold text-slate-800 mt-2">WhatsApp Chat</span>
              <span className="text-[11px] text-slate-500 mt-0.5">Instant live chat</span>
            </a>

            {/* Email Support */}
            <a
              href={`mailto:${email}`}
              className="p-3.5 bg-white rounded-xl border border-slate-200 hover:border-indigo-300 hover:shadow-xs transition flex flex-col items-center text-center group"
            >
              <div className="w-9 h-9 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Mail className="h-4.5 w-4.5" />
              </div>
              <span className="text-xs font-bold text-slate-800 mt-2">Email Desk</span>
              <span className="text-[11px] text-slate-500 truncate max-w-full mt-0.5">{email}</span>
            </a>
          </div>

          {/* Trust Guarantees */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-white border border-slate-200 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <ShieldCheck className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="font-bold text-slate-800">100% Authentic</p>
                <p className="text-[11px] text-slate-500">Verified marketplace sellers</p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-white border border-slate-200 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-sky-50 text-[#0284C7] flex items-center justify-center shrink-0">
                <RotateCcw className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="font-bold text-slate-800">14-Day Easy Return</p>
                <p className="text-[11px] text-slate-500">Hassle-free doorstep pickup</p>
              </div>
            </div>
          </div>

          {/* Frequently Asked Questions */}
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
              <HelpCircle className="h-3.5 w-3.5" />
              <span>Frequently Asked Questions</span>
            </div>

            <div className="space-y-2">
              {faqs.map((faq, idx) => {
                const isOpen = expandedFaq === idx
                return (
                  <div
                    key={idx}
                    className="bg-white rounded-xl border border-slate-200 overflow-hidden transition"
                  >
                    <button
                      type="button"
                      onClick={() => toggleFaq(idx)}
                      className="w-full p-3.5 text-left flex items-center justify-between gap-3 text-xs font-bold text-slate-800 hover:text-[#0284C7] transition cursor-pointer"
                    >
                      <span>{faq.q}</span>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 text-[#0284C7] shrink-0" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="px-3.5 pb-3.5 pt-0 text-xs text-slate-600 leading-relaxed border-t border-slate-100 bg-slate-50/50">
                        {faq.a}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

