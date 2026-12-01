import { Metadata } from 'next'
import Link from 'next/link'
import { BRAND } from '@/lib/brand'
import { LoginView } from '@/components/views/login-view'
import { ArrowLeft, ShieldCheck, HelpCircle } from 'lucide-react'

export const metadata: Metadata = {
  title: `Create Account - ${BRAND.name}`,
  description: `Create your free account on ${BRAND.name} to shop from thousands of products with nationwide delivery.`,
}

export default function RegisterPage() {
  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#F8FAFC]">
      {/* Sleek, dedicated Auth Top Navigation Bar */}
      <header className="w-full bg-white border-b border-[#E2E8F0] py-3 px-4 sm:px-8 shrink-0">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group">
            <span className="text-xl sm:text-2xl font-black text-[#0284C7] tracking-tight group-hover:opacity-90 transition">
              {BRAND.name}
            </span>
            <span className="hidden sm:inline-block text-[11px] font-semibold text-[#075985] bg-[#F0F9FF] border border-sky-200 px-2.5 py-0.5 rounded-full">
              New Account Registration
            </span>
          </Link>
          <div className="flex items-center gap-4 text-xs font-semibold">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-[#64748B] hover:text-[#0284C7] transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Store
            </Link>
            <span className="text-slate-300">|</span>
            <span className="text-[#64748B] hidden sm:inline-flex items-center gap-1">
              <HelpCircle className="h-3.5 w-3.5 text-sky-500" /> Need Help?
            </span>
          </div>
        </div>
      </header>

      {/* Main Registration Card */}
      <main className="flex-1 flex items-center justify-center py-4 px-2 sm:px-4">
        <LoginView initialMode="register" />
      </main>

      {/* Clean Compact Footer */}
      <footer className="w-full bg-white border-t border-[#E2E8F0] py-3 px-4 text-center text-xs text-[#64748B] shrink-0">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-1 text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>256-Bit SSL Encrypted &amp; Verified Checkout Protection</span>
          </div>
          <div>
            &copy; {new Date().getFullYear()} {BRAND.name}. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  )
}
