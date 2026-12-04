import React, { useEffect, useRef, useState } from 'react'

import type { SmartAccountBalanceRow } from '@latch/types'

import chevronDownUrl from 'url:../../../../assets/send/icon-chevron-down.svg'

import { SendTokenAvatar } from './SendTokenAvatar'

/**
 * Balance pill with token switcher + Max (Figma 908:19352, dropdown 1713:22945).
 * The pill shows the selected token's balance; the menu lists the other sendable tokens.
 */
export function SendAmountTokenControls({
  token,
  otherTokens,
  maxDisabled,
  onSelectToken,
  onMax,
}: {
  token: SmartAccountBalanceRow
  otherTokens: SmartAccountBalanceRow[]
  maxDisabled?: boolean
  onSelectToken: (token: SmartAccountBalanceRow) => void
  onMax: () => void
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const canSwitch = otherTokens.length > 0

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="flex items-center gap-4">
      <div ref={rootRef} className="relative">
        <button
          type="button"
          onClick={() => canSwitch && setOpen((v) => !v)}
          aria-haspopup={canSwitch ? 'listbox' : undefined}
          aria-expanded={canSwitch ? open : undefined}
          aria-label={`${token.amount} ${token.code}${canSwitch ? ', change token' : ''}`}
          className="flex max-w-[240px] items-center gap-2 rounded-[40px] border border-solid border-[#1a1a1a] bg-[#0f0f0f] px-[14px] py-2"
        >
          <SendTokenAvatar
            code={token.code}
            issuer={token.issuer}
            iconUrl={token.iconUrl}
            size="sm"
          />
          <span className="min-w-0 truncate whitespace-nowrap text-[12px] font-normal leading-5 text-[#706f6f]">
            {token.amount} {token.code}
          </span>
          {canSwitch ? (
            <img src={chevronDownUrl} alt="" className="block size-4 shrink-0" aria-hidden />
          ) : null}
        </button>

        {open ? (
          <ul
            role="listbox"
            aria-label="Choose token"
            className="absolute left-[6px] top-[calc(100%+3px)] z-20 max-h-[192px] w-[163px] overflow-y-auto overflow-x-clip rounded-[16px] bg-[#1f1f1f]"
          >
            {otherTokens.map((t) => (
              <li key={t.sacContractId} role="option" aria-selected={false}>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false)
                    onSelectToken(t)
                  }}
                  className="flex w-full items-center justify-center gap-1 border-b border-solid border-[rgba(112,111,111,0.22)] py-3"
                >
                  <SendTokenAvatar code={t.code} issuer={t.issuer} iconUrl={t.iconUrl} size="sm" />
                  <span className="whitespace-nowrap text-[16px] font-normal leading-6 text-white">
                    {t.code}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <button
        type="button"
        onClick={onMax}
        disabled={maxDisabled}
        className="flex items-center rounded-[40px] border border-solid border-[#1a1a1a] bg-[#0f0f0f] px-[14px] py-2 text-[12px] font-normal leading-5 text-[#706f6f] disabled:opacity-50"
      >
        Max
      </button>
    </div>
  )
}
