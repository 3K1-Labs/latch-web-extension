import React, { useRef, useState } from 'react'

/**
 * Big amount entry (Figma 908:19340 empty, 908:19523 typing): 56px figure, 16px unit,
 * white caret between them while focused. Empty shows a grey "0".
 */
export function SendAmountDisplay({
  amount,
  symbol,
  onAmountChange,
}: {
  amount: string
  symbol: string
  onAmountChange: (next: string) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [focused, setFocused] = useState(false)
  const isEmpty = amount.length === 0

  const handleChange = (raw: string) => {
    const cleaned = raw.replace(/[^\d.]/g, '')
    // One decimal point at most.
    const [whole, ...rest] = cleaned.split('.')
    onAmountChange(rest.length > 0 ? `${whole}.${rest.join('')}` : whole)
  }

  return (
    <div
      className="flex h-[72px] w-full cursor-text items-end justify-center font-semibold"
      onClick={() => inputRef.current?.focus()}
      role="presentation"
    >
      {/* The sizer span sets the width from the text; the input covers it exactly. */}
      <span className="relative block min-w-0 max-w-[230px] text-[56px] leading-[72px] tracking-[-1.4px]">
        <span aria-hidden className="invisible block whitespace-pre">
          {amount || '0'}
        </span>
        <input
          ref={inputRef}
          type="text"
          inputMode="decimal"
          size={1}
          value={amount}
          onChange={(e) => handleChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="0"
          aria-label={`Amount in ${symbol}`}
          className={[
            'absolute inset-0 h-full w-full min-w-0 bg-transparent p-0 font-semibold caret-transparent outline-none placeholder:text-[#a09f9f]',
            '[font-size:inherit] [letter-spacing:inherit] [line-height:inherit]',
            isEmpty ? 'text-[#a09f9f]' : 'text-white',
          ].join(' ')}
        />
      </span>
      {focused ? (
        <span
          aria-hidden
          className="mb-[8.5px] ml-[3px] h-[57px] w-0.5 shrink-0 rounded-[2px] bg-white"
        />
      ) : null}
      <span
        className={[
          'mb-3 shrink-0 whitespace-nowrap text-[16px] leading-6',
          focused ? 'ml-[1.5px]' : 'ml-[7px]',
          isEmpty ? 'text-[#a09f9f]' : 'text-[#706f6f]',
        ].join(' ')}
      >
        {symbol}
      </span>
    </div>
  )
}
