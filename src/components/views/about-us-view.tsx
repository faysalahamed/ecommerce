'use client'

import React from 'react'
import { useStore } from '@/lib/store'
import {
  ShieldCheck,
  Truck,
  RotateCcw,
  Headphones,
  Award,
  Users,
  Building,
  Target,
  Compass,
  Sparkles,
  ArrowRight,
  ChevronRight,
  Store,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BRAND } from '@/lib/brand'
import { DEFAULT_ABOUT_US_CONFIG } from '@/lib/promo-config'

export function AboutUsView() {
  const navigate = useStore((s) => s.navigate)
  const siteConfig = useStore((s) => s.siteConfig)
  const config = siteConfig?.aboutUsConfig || DEFAULT_ABOUT_US_CONFIG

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
          <span className="text-slate-800 font-semibold">About Us</span>
        </div>
      </div>

      {/* Hero Banner Section */}
      <div className="relative bg-gradient-to-br from-[#0369A1] via-[#0284C7] to-[#38BDF8] text-white py-16 sm:py-20 px-4 overflow-hidden shadow-sm">
        <div className="max-w-[1188px] mx-auto relative z-10 text-center space-y-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/15 backdrop-blur-md text-white border border-white/20 uppercase tracking-wider">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" /> About {BRAND.name}
          </span>
          <h1 className="text-2xl sm:text-4xl md:text-5xl font-black max-w-3xl mx-auto leading-tight tracking-tight drop-shadow-xs">
            {config.title}
          </h1>
          <p className="text-sm sm:text-base text-sky-100 max-w-2xl mx-auto leading-relaxed">
            {config.subtitle}
          </p>
        </div>

        {/* Decorative background blurs */}
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-white/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-cyan-400/20 rounded-full blur-3xl pointer-events-none" />
      </div>

      <div className="max-w-[1188px] mx-auto px-4 -mt-8 relative z-20 space-y-12">
        {/* Key Statistics Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          {config.stats.map((st, i) => (
            <div
              key={i}
              className="bg-white rounded-2xl p-5 sm:p-6 text-center border border-slate-200/80 shadow-md hover:shadow-lg transition-shadow"
            >
              <div className="text-2xl sm:text-3xl font-black text-[#0284C7] tracking-tight">
                {st.value}
              </div>
              <div className="text-xs sm:text-sm font-semibold text-slate-600 mt-1">
                {st.label}
              </div>
            </div>
          ))}
        </div>

        {/* Mission & Vision Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-3">
            <div className="w-12 h-12 rounded-xl bg-sky-50 text-[#0284C7] flex items-center justify-center mb-4">
              <Target className="h-6 w-6" />
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">Our Mission</h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {config.mission}
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-3">
            <div className="w-12 h-12 rounded-xl bg-cyan-50 text-[#0284C7] flex items-center justify-center mb-4">
              <Compass className="h-6 w-6" />
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">Our Vision</h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {config.vision}
            </p>
          </div>
        </div>

        {/* Our Story & Background */}
        <div className="bg-white rounded-2xl p-6 sm:p-10 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <span className="w-2 h-6 bg-[#0284C7] rounded-full inline-block" />
            <h2 className="text-lg sm:text-2xl font-bold text-slate-900">Our Story</h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-700 leading-loose whitespace-pre-line">
            {config.story}
          </p>
        </div>

        {/* Four Trust Pillars */}
        <div className="space-y-6">
          <div className="text-center space-y-1.5">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Why Customers Trust {BRAND.name}</h2>
            <p className="text-xs sm:text-sm text-slate-500 max-w-xl mx-auto">
              Our commitment to authenticity, speed, and safety is at the heart of every single order.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {config.features.map((ft, idx) => {
              const icons = [ShieldCheck, Truck, RotateCcw, Headphones]
              const IconComp = icons[idx % icons.length]
              return (
                <div
                  key={idx}
                  className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-xs hover:border-[#0284C7] transition space-y-3"
                >
                  <div className="w-10 h-10 rounded-lg bg-sky-50 text-[#0284C7] flex items-center justify-center">
                    <IconComp className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-800">{ft.title}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">{ft.description}</p>
                </div>
              )
            })}
          </div>
        </div>

        {/* Bottom Call to Action */}
        <div className="bg-gradient-to-r from-slate-900 via-sky-950 to-slate-900 text-white rounded-2xl p-8 sm:p-10 text-center space-y-4 shadow-lg">
          <h2 className="text-xl sm:text-3xl font-black tracking-tight">
            Start Shopping or Grow Your Business With Us
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto">
            Join thousands of satisfied shoppers and verified sellers across Bangladesh today.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2 flex-wrap">
            <Button
              type="button"
              onClick={() => navigate({ name: 'home' })}
              className="bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold text-xs h-10 px-6 rounded-xl shadow-md"
            >
              Explore Products <ArrowRight className="h-4 w-4 ml-1.5" />
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate({ name: 'contact' })}
              className="bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs h-10 px-6 rounded-xl"
            >
              Contact Our Team
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

