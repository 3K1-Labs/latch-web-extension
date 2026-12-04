import React from 'react'

/** USD presets (Figma 908:19344). They share the row so it fits the 312px popup column. */
const PRESETS = [100, 500, 1000] as const

export function SendQuickAmountButtons({
  onSelect,
  disabled = false,
}: {
  onSelect: (usd: number) => void
  disabled?: boolean
}) {
  return (
    <div className="flex w-full shrink-0 items-center gap-3">
      {PRESETS.map((usd) => (
        <button
          key={usd}
          type="button"
          disabled={disabled}
          onClick={() => onSelect(usd)}
          className="flex min-w-0 flex-1 items-center justify-center rounded-[40px] border border-solid border-[#1a1a1a] bg-[#0f0f0f] px-4 py-3 text-[16px] font-normal leading-6 tracking-[0.32px] text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          ${usd}
        </button>
      ))}
    </div>
  )
}
