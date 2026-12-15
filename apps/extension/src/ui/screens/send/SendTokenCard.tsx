import React from 'react'

import type { SmartAccountBalanceRow } from '@latch/types'

import { tokenDisplayName } from '../../lib/sendAddress'
import { formatChangePercent } from '../home/components/HomeBalanceOverview'
import { SendTokenAvatar } from './SendTokenAvatar'

const usdFormat = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

function formatUsd(value: number | undefined | null): string | null {
  if (value == null || !Number.isFinite(value)) return null
  return usdFormat.format(value)
}

/** Asset card (Figma 908:18849): logo, name, unit price + 24h change, USD balance, token amount. */
export function SendTokenCard({
  token,
  onSelect,
}: {
  token: SmartAccountBalanceRow
  onSelect: () => void
}) {
  const name = tokenDisplayName(token.code)
  const price = formatUsd(token.priceUsd)
  const change =
    token.change24hPercent != null ? formatChangePercent(String(token.change24hPercent)) : null
  const changeNegative = token.change24hPercent != null && token.change24hPercent < 0
  const balanceUsdNum = token.balanceUsd != null ? parseFloat(token.balanceUsd) : NaN
  const balanceUsd = formatUsd(Number.isFinite(balanceUsdNum) ? balanceUsdNum : null)

  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex w-full items-center gap-[14px] rounded-[16px] border border-solid border-[#1a1a1a] bg-[#0f0f0f] px-5 py-4 text-left"
    >
      <SendTokenAvatar code={token.code} issuer={token.issuer} iconUrl={token.iconUrl} />
      <div className="flex min-w-0 flex-1 items-center justify-between gap-3 leading-6">
        <div className="flex min-w-0 flex-col gap-[2px]">
          <p className="truncate text-[16px] font-normal tracking-[0.32px] text-white">{name}</p>
          <div className="flex items-center gap-2 whitespace-nowrap text-[12px] tracking-[0.24px]">
            <span className="font-normal text-[#706f6f]">{price ?? '—'}</span>
            {change != null ? (
              <span
                className={[
                  'font-medium',
                  changeNegative ? 'text-[#e5484d]' : 'text-[#27c11f]',
                ].join(' ')}
              >
                {change}
              </span>
            ) : null}
          </div>
        </div>
        <div className="flex min-w-0 flex-col items-end gap-[2px] text-right">
          <p className="whitespace-nowrap text-[16px] font-medium tracking-[0.32px] text-white">
            {balanceUsd ?? '—'}
          </p>
          <p className="max-w-full truncate text-[12px] font-normal tracking-[0.24px] text-[#706f6f]">
            {token.amount} {token.code}
          </p>
        </div>
      </div>
    </button>
  )
}
