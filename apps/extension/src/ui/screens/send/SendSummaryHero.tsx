import React from 'react'

import type { SmartAccountBalanceRow } from '@latch/types'

import { cryptoToFiat } from '../../lib/sendAmount'
import { SendTokenAvatar } from './SendTokenAvatar'

export function formatSummaryAmountLine(amount: string, symbol: string): string {
  const trimmed = amount.trim()
  if (!trimmed) return `0${symbol}`
  return `${trimmed}${symbol}`
}

const usdFormat = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** Token logo, amount + unit, USD value (Figma 908:19684). */
export function SendSummaryHero({
  token,
  amount,
  priceUsd,
}: {
  token: SmartAccountBalanceRow
  amount: string
  priceUsd: number | null
}) {
  const fiat = cryptoToFiat(amount, priceUsd)
  const fiatNum = fiat != null ? parseFloat(fiat) : NaN

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <SendTokenAvatar code={token.code} issuer={token.issuer} iconUrl={token.iconUrl} size="lg" />
      <div className="flex w-full flex-col items-center">
        <p className="flex max-w-full items-end gap-1 whitespace-nowrap font-semibold text-white">
          <span className="min-w-0 truncate text-[56px] leading-[72px] tracking-[-1.4px]">
            {amount.trim() || '0'}
          </span>
          <span className="mb-3 shrink-0 text-[16px] leading-6">{token.code}</span>
        </p>
        <p className="text-center text-[16px] font-normal leading-6 tracking-[0.32px] text-[#706f6f]">
          {Number.isFinite(fiatNum) ? usdFormat.format(fiatNum) : '—'}
        </p>
      </div>
    </div>
  )
}
