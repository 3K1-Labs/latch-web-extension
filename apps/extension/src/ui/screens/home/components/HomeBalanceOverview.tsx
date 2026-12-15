import React from 'react'

import eyeOffUrl from 'url:../../../../../assets/home/icon-eye-off.svg'
import eyeVisibleUrl from 'url:../../../../../assets/home/icon-eye-visible.svg'
import type { BalanceChange24h } from '../../../hooks/usePortfolioAndHistory'
import { formatDisplay2dp } from '../../../lib/formatDisplay'

function parseUsd(value?: string | null): number | null {
  if (value == null || value.trim() === '') return null
  const n = parseFloat(value.replace(/[^0-9.-]/g, ''))
  return Number.isFinite(n) ? n : null
}

const usdWhole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const usdCents = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/**
 * Figma: an empty wallet reads "0.00"; a funded one reads "$74,560" (dollar sign, grouping,
 * cents only when there are any). No price data at all → "—" rather than a fake zero.
 */
export function formatHomeBalance(totalBalanceUsd?: string | null): string {
  const n = parseUsd(totalBalanceUsd)
  if (n == null) return '—'
  if (n === 0) return formatDisplay2dp(0)
  const whole = Math.abs(n * 100) % 100 === 0
  return `$${(whole ? usdWhole : usdCents).format(n)}`
}

/** "-3.1%" / "+2.0%" / "0.0%" — one decimal as in the design. */
export function formatChangePercent(percent: string): string {
  const n = parseFloat(percent)
  if (!Number.isFinite(n)) return '—'
  const rounded = Math.round(n * 10) / 10
  const sign = rounded > 0 ? '+' : ''
  return `${sign}${(rounded === 0 ? 0 : rounded).toFixed(1)}%`
}

/** Total balance block (Figma 895:22500 / 895:22784): label pill, amount, 24h change row. */
export function HomeBalanceOverview({
  totalBalanceUsd,
  change24h,
  hidden,
  onToggleHidden,
}: {
  totalBalanceUsd?: string | null
  change24h?: BalanceChange24h | null
  hidden: boolean
  onToggleHidden: () => void
}) {
  const mainDisplay = hidden ? '***' : formatHomeBalance(totalBalanceUsd)
  const changeUsd = change24h ? parseFloat(change24h.usd) : NaN
  const approxDisplay = hidden
    ? '***'
    : Number.isFinite(changeUsd)
      ? `~${formatDisplay2dp(Math.abs(changeUsd))}`
      : null
  const percentDisplay = hidden ? '***' : change24h ? formatChangePercent(change24h.percent) : null

  return (
    <div className="flex h-[102px] flex-col items-center justify-between">
      <button
        type="button"
        onClick={onToggleHidden}
        className="flex shrink-0 items-center justify-center gap-1 rounded-[27px] px-2 py-1"
        aria-label={hidden ? 'Show balance' : 'Hide balance'}
      >
        <span className="relative size-4 shrink-0 overflow-clip">
          {hidden ? (
            <img src={eyeVisibleUrl} alt="" className="block size-full" aria-hidden />
          ) : (
            <img
              src={eyeOffUrl}
              alt=""
              className="absolute left-[7.5%] top-[7.5%] block size-[85%]"
              aria-hidden
            />
          )}
        </span>
        <span className="whitespace-nowrap text-[12px] font-medium leading-[20px] text-[#706f6f]">
          Total Balance
        </span>
      </button>

      <div className="flex shrink-0 flex-col items-center justify-center gap-1 whitespace-nowrap">
        <p className="font-subjectivity text-[44px] font-bold leading-[40px] tracking-[-2px] text-white">
          {mainDisplay}
        </p>
        {/* Row keeps its 20px height while change data is unavailable so the layout doesn't jump. */}
        <div className="flex h-5 items-center gap-1 text-[12px] font-normal leading-[20px]">
          {approxDisplay != null ? <span className="text-[#706f6f]">{approxDisplay}</span> : null}
          {percentDisplay != null ? (
            <span className="text-[rgba(162,162,162,0.55)]">{percentDisplay}</span>
          ) : null}
        </div>
      </div>
    </div>
  )
}
