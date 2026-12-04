import React, { useEffect, useRef, useState } from 'react'

import chevronDownUrl from 'url:../../../../../assets/swap/icon-chevron-down.svg'
import type { SwapTokenVm } from '../../../swap/swapVm'
import { SwapTokenIcon } from './SwapTokenIcon'

/**
 * Token pill (Figma 895:24571) that opens the token dropdown (1565:13258) 8px below it,
 * right-aligned. Closes on outside click or Escape.
 */
export function SwapTokenDropdown({
  token,
  tokens,
  onSelect,
  label,
}: {
  token: SwapTokenVm
  tokens: SwapTokenVm[]
  onSelect: (tokenId: string) => void
  label: string
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${token.symbol}`}
        className="flex items-center gap-[6px] rounded-[40px] bg-[#1f1f1f] px-3 py-2"
      >
        <span className="flex items-center gap-1">
          <SwapTokenIcon token={token} />
          <span className="max-w-[96px] truncate whitespace-nowrap text-[16px] font-normal leading-6 text-white">
            {token.symbol}
          </span>
        </span>
        <img src={chevronDownUrl} alt="" className="block size-[18px] shrink-0" aria-hidden />
      </button>

      {open ? (
        <ul
          role="listbox"
          aria-label={`${label} token`}
          className="absolute right-0 top-[calc(100%+8px)] z-30 max-h-[240px] w-[113px] overflow-y-auto overflow-x-clip rounded-2xl bg-[#1f1f1f]"
        >
          {tokens.map((t) => (
            <li
              key={t.id}
              role="option"
              aria-selected={t.id === token.id}
              className="[&:last-child>button]:border-b-0"
            >
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  onSelect(t.id)
                }}
                className="flex w-full items-center justify-center gap-1 border-b border-solid border-[rgba(112,111,111,0.22)] px-2 py-3"
              >
                <SwapTokenIcon token={t} />
                <span className="min-w-0 truncate whitespace-nowrap text-[16px] font-normal leading-6 text-white">
                  {t.symbol}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
