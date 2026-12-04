import React from 'react'

import type { HistoryKind } from '../../types/history'

export type HistoryFilter = 'all' | HistoryKind

const PILLS: { id: HistoryFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'sent', label: 'Send' },
  { id: 'received', label: 'Receive' },
  { id: 'deposit', label: 'Deposit' },
  { id: 'swap', label: 'Swaps' },
]

/** Pill filter bar (Figma 897:32365). Scrolls sideways when the pills don't fit. */
export function HistoryFilterChips({
  active,
  onChange,
}: {
  active: HistoryFilter
  onChange: (f: HistoryFilter) => void
}) {
  return (
    <div
      className="h-12 w-full shrink-0 overflow-x-auto overflow-y-clip rounded-[40px] bg-[#0f0f0f]"
      role="tablist"
      aria-label="Filter transactions"
    >
      <div className="flex w-max items-center gap-1 p-1">
        {PILLS.map((pill) => {
          const isActive = pill.id === active
          return (
            <button
              key={pill.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(pill.id)}
              className={[
                'flex h-10 shrink-0 items-center justify-center whitespace-nowrap rounded-[100px] px-4 py-[10px] text-[14px] leading-[16px]',
                isActive
                  ? 'min-w-[68px] bg-[#ffc508] font-medium text-black'
                  : 'font-normal tracking-[0.14px] text-[#a09f9f]',
              ].join(' ')}
            >
              {pill.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
