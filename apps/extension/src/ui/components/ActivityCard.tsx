import React, { useCallback, useEffect, useMemo, useState } from 'react'

import swapGlyphUrl from 'url:../../../assets/home/action-swap.svg'
import activityArrowUrl from 'url:../../../assets/home/icon-activity-arrow.svg'
import stellarIconUrl from 'url:../../../assets/icons/stellar.svg'
import { truncateMiddle } from '../lib/sendAddress'
import { useAddressBook } from '../screens/send/useAddressBook'
import type { HistoryItemVm } from '../types/history'

const usd2 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const TITLE: Record<HistoryItemVm['kind'], string> = {
  sent: 'Sent',
  received: 'Received',
  deposit: 'Deposit',
  swap: 'Swap',
}

/**
 * "$650.00" when priced (Figma), else the on-chain amount (e.g. "25.00 XLM").
 * No +/- sign: the card title already says which way it went.
 */
export function activityAmountDisplay(item: HistoryItemVm): string {
  if (item.amountUsd) {
    const n = parseFloat(item.amountUsd.replace(/[^0-9.-]/g, ''))
    if (Number.isFinite(n)) return `$${usd2.format(Math.abs(n))}`
  }
  return item.amountLabel.replace(/^[+-]\s*/, '')
}

/**
 * Second line. Swap pair → "XLM → USDC". Outgoing → "To: …", incoming → "From: …",
 * using the address-book name when one is saved, else a short address.
 */
export function activitySubtitle(
  item: HistoryItemVm,
  nameForAddress: (address: string) => string | undefined
): string {
  if (item.swap) return `${item.swap.paid.assetCode} → ${item.swap.received.assetCode}`
  const incoming =
    item.kind === 'received' ||
    item.kind === 'deposit' ||
    (item.kind === 'swap' && item.direction === 'received')
  const address = (incoming ? item.from : item.to)?.trim() ?? ''
  const label = address ? (nameForAddress(address) ?? truncateMiddle(address, 4, 4)) : '—'
  return `${incoming ? 'From' : 'To'}: ${label}`
}

/** Address-book lookup for activity subtitles (names saved by the user, local only). */
export function useAddressBookNameLookup(): (address: string) => string | undefined {
  const { entries } = useAddressBook()
  const namesByAddress = useMemo(
    () => new Map(entries.map((e) => [e.address.trim(), e.name.trim()] as const)),
    [entries]
  )
  return useCallback(
    (address: string) => namesByAddress.get(address.trim()) || undefined,
    [namesByAddress]
  )
}

/** Round token icon: Stellar logo for XLM, the token's icon when known, else its first letter. */
export function ActivityTokenIcon({
  assetCode,
  iconUrl,
  className = 'size-8 text-sm',
}: {
  assetCode: string
  iconUrl?: string | null
  /** Size and fallback-letter size, e.g. `size-8 text-sm`. */
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [iconUrl, assetCode])

  const isXlm = assetCode.trim().toUpperCase() === 'XLM'
  const src = isXlm ? stellarIconUrl : failed ? null : iconUrl

  return (
    <span
      className={[
        'relative flex shrink-0 items-center justify-center overflow-clip rounded-full',
        className,
      ].join(' ')}
    >
      {src ? (
        <img
          src={src}
          alt=""
          className="absolute inset-0 size-full object-cover"
          onError={() => setFailed(true)}
          aria-hidden
        />
      ) : (
        <span className="flex size-full items-center justify-center bg-[#1a1a1a] font-semibold text-white">
          {(assetCode.trim()[0] ?? '?').toUpperCase()}
        </span>
      )}
    </span>
  )
}

function TitleGlyph({ item }: { item: HistoryItemVm }) {
  if (item.kind === 'swap') {
    return <img src={swapGlyphUrl} alt="" className="block size-4 shrink-0" aria-hidden />
  }
  // Received/deposit use the Figma arrow as-is (down-right); sent flips it vertically.
  return (
    <img
      src={activityArrowUrl}
      alt=""
      className={[
        'block size-4 shrink-0 brightness-0 invert',
        item.kind === 'sent' ? '-scale-y-100' : '',
      ].join(' ')}
      aria-hidden
    />
  )
}

/** Activity card (Figma 897:32381 received, 897:32394 sent; swap follows the same layout). */
export function ActivityCard({
  item,
  subtitle,
  onClick,
}: {
  item: HistoryItemVm
  subtitle: string
  onClick?: () => void
}) {
  const pending = item.status === 'pending'

  return (
    <button
      type="button"
      onClick={onClick}
      // Figma draws the 1px divider inside the 74px card, so bottom padding is 15px.
      className="flex w-full shrink-0 items-start justify-between gap-[11px] border-b border-solid border-[#1d1d1d] px-[18px] pb-[15px] pt-4 text-left"
    >
      <span className="flex min-w-0 flex-1 items-center gap-[13px]">
        <ActivityTokenIcon assetCode={item.assetCode} iconUrl={item.iconUrl} />
        <span className="flex min-w-0 flex-col items-start gap-1">
          <span className="flex items-center gap-2">
            <span className="whitespace-nowrap text-[16px] font-medium leading-[24px] text-white">
              {TITLE[item.kind]}
            </span>
            <TitleGlyph item={item} />
          </span>
          <span className="max-w-full truncate text-[14px] font-normal leading-[14px] text-[#706f6f]">
            {subtitle}
          </span>
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1 text-right">
        <span className="whitespace-nowrap text-[16px] font-semibold leading-[24px] text-white">
          {activityAmountDisplay(item)}
        </span>
        <span
          className={[
            'whitespace-nowrap text-[14px] font-normal leading-[14px]',
            pending ? 'text-[#ffbb2c]' : 'text-[#27c11f]',
          ].join(' ')}
        >
          {pending ? 'Pending' : 'Completed'}
        </span>
      </span>
    </button>
  )
}
