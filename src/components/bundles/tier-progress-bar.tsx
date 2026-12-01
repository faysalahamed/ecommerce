'use client'

import React from 'react'
import { Sparkles, Gift, Check, Flame, Award } from 'lucide-react'
import { BundleConfig, FlexiCalculationState } from '@/types/bundle'

interface TierProgressBarProps {
  config: BundleConfig
  state: FlexiCalculationState
}

export function TierProgressBar({ config, state }: TierProgressBarProps) {
  const { totalItems, activeTier, nextTier, itemsNeededForNextTier, discountAmount } = state
  const tiers = [...(config.tiers || [])].sort((a, b) => a.minItems - b.minItems)

  if (tiers.length === 0) return null

  const maxTierItems = tiers[tiers.length - 1].minItems
  const overallPercentage = Math.min(100, Math.round((totalItems / maxTierItems) * 100))

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-5 border border-sky-200/90 shadow-sm space-y-3.5">
      {/* Top Header & Status Notification */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-sky-100 text-sky-700">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <span>Dynamic Tiered Discounts</span>
              {activeTier && (
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                  {activeTier.badge || `${activeTier.discountPercent}% OFF`}
                </span>
              )}
            </h3>
            <p className="text-[11px] text-slate-500">
              Mix and match {config.unitPlural.toLowerCase()} to unlock higher savings!
            </p>
          </div>
        </div>

        {/* Dynamic Motivation / Milestone Alert */}
        <div className="text-right">
          {nextTier ? (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-200 text-xs font-bold animate-pulse">
              <Flame className="h-3.5 w-3.5 text-amber-500" />
              <span>
                Add <strong className="text-sky-700 font-extrabold">{itemsNeededForNextTier} more</strong>{' '}
                {itemsNeededForNextTier === 1 ? config.unitSingular : config.unitPlural} to unlock{' '}
                <strong className="text-emerald-700 font-extrabold">{nextTier.discountPercent}% OFF</strong>!
              </span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-900 border border-emerald-200 text-xs font-bold">
              <Award className="h-3.5 w-3.5 text-emerald-600" />
              <span>🎉 Top Tier VIP Discount ({activeTier?.discountPercent || 15}%) Unlocked!</span>
            </div>
          )}
        </div>
      </div>

      {/* Progress Bar Container */}
      <div className="relative pt-2 pb-1">
        {/* Track Line */}
        <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden border border-slate-200/80 p-0.5">
          <div
            className="h-full bg-gradient-to-r from-sky-500 via-indigo-500 to-emerald-500 rounded-full transition-all duration-500 ease-out shadow-xs"
            style={{ width: `${overallPercentage}%` }}
          />
        </div>

        {/* Milestone Steps Markers */}
        <div className="grid grid-cols-3 gap-2 mt-3 pt-1">
          {tiers.map((tier, idx) => {
            const isReached = totalItems >= tier.minItems
            const isCurrent = activeTier?.minItems === tier.minItems
            return (
              <div
                key={idx}
                className={`relative p-2.5 rounded-xl border text-center transition-all ${
                  isCurrent
                    ? 'bg-sky-50/80 border-sky-400 ring-2 ring-sky-300/40 shadow-xs'
                    : isReached
                    ? 'bg-emerald-50/60 border-emerald-300'
                    : 'bg-slate-50 border-slate-200/80 opacity-80'
                }`}
              >
                <div className="flex items-center justify-center gap-1 mb-0.5">
                  {isReached ? (
                    <span className="w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px] font-bold">
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                  ) : (
                    <span className="w-4 h-4 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center text-[10px] font-bold">
                      {tier.minItems}
                    </span>
                  )}
                  <span className={`text-xs font-extrabold ${isReached ? 'text-emerald-700' : 'text-slate-700'}`}>
                    {tier.discountPercent}% OFF
                  </span>
                </div>

                <div className="text-[11px] font-semibold text-slate-800 line-clamp-1">
                  {tier.tierName}
                </div>

                <div className="text-[10px] text-slate-500 font-medium">
                  {tier.minItems}+ {config.unitPlural}
                </div>

                {tier.perksNotice && (
                  <div className="text-[9px] font-bold text-amber-700 bg-amber-50 rounded px-1 py-0.5 mt-1 border border-amber-100 flex items-center justify-center gap-1 line-clamp-1">
                    <Gift className="h-2.5 w-2.5 shrink-0" />
                    <span>{tier.perksNotice}</span>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

