import React from 'react'

import toggleIconUrl from 'url:../../../../../assets/swap/icon-usd-toggle.svg'

/** 24px pale-green toggle next to the pay USD value (Figma 895:24584): enter USD vs token. */
export function SwapUsdToggle({
  usdMode,
  disabled,
  onToggle,
}: {
  usdMode: boolean
  disabled?: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      aria-pressed={usdMode}
      aria-label={usdMode ? 'Enter amount in token' : 'Enter amount in USD'}
      className="relative size-6 shrink-0 overflow-clip rounded-[90.932px] bg-[#f8fceb] disabled:opacity-50"
    >
      <img
        src={toggleIconUrl}
        alt=""
        className="absolute left-[6px] top-[6px] block size-3 -rotate-90"
        aria-hidden
      />
    </button>
  )
}
