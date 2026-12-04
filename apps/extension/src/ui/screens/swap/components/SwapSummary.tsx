import React from 'react'

import arrowDarkUrl from 'url:../../../../../assets/swap/icon-row-arrow.svg'
import arrowWhiteUrl from 'url:../../../../../assets/swap/icon-row-arrow-white.svg'

type SummaryRow = {
  label: string
  value: React.ReactNode
  /** Figma shows a 12×24 arrow after some values: dark on Gas Account / Network Fee, white on Provider. */
  arrow?: 'dark' | 'white'
}

function Row({ row }: { row: SummaryRow }) {
  return (
    <div className="flex w-full items-center justify-between gap-3 py-2">
      <span className="w-32 shrink-0 text-[16px] font-normal leading-6 tracking-[0.32px] text-[#706f6f]">
        {row.label}
      </span>
      <span className="flex min-w-0 items-center justify-end gap-[10px]">
        <span className="min-w-0 max-w-[161px] truncate text-right text-[16px] font-medium leading-6 tracking-[0.32px] text-white">
          {row.value}
        </span>
        {row.arrow ? (
          <img
            src={row.arrow === 'white' ? arrowWhiteUrl : arrowDarkUrl}
            alt=""
            className="block h-6 w-3 shrink-0"
            aria-hidden
          />
        ) : null}
      </span>
    </div>
  )
}

/** Quote summary (Figma 895:24811): 14px label over a rounded card of 40px rows. */
export function SwapSummary({
  gasAccount,
  networkFee,
  provider,
  receiveAddress,
}: {
  gasAccount: string
  networkFee: string
  provider: string
  receiveAddress: string
}) {
  const rows: SummaryRow[] = [
    { label: 'Gas Account', value: gasAccount, arrow: 'dark' },
    { label: 'Network Fee', value: networkFee, arrow: 'dark' },
    { label: 'Provider', value: provider, arrow: 'white' },
    { label: 'Receive Address', value: receiveAddress },
  ]
  return (
    <section className="flex w-full flex-col items-start gap-3">
      <h2 className="w-full text-[14px] font-normal leading-[22px] tracking-[0.14px] text-[#a09f9f]">
        Summary
      </h2>
      <div className="flex w-full flex-col items-end gap-2 rounded-[20px] border border-solid border-[#1a1a1a] bg-[#0f0f0f] p-5">
        {rows.map((row) => (
          <Row key={row.label} row={row} />
        ))}
      </div>
    </section>
  )
}

/** White pill button (Figma 895:24842 "Primary Buttons"): 48px, 16px medium #111 text. */
export function SwapPrimaryButton({
  label,
  disabled,
  onClick,
}: {
  label: string
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-[100px] bg-white px-6 py-3 text-[16px] font-medium leading-6 text-[#111] disabled:opacity-50"
    >
      {label}
    </button>
  )
}
