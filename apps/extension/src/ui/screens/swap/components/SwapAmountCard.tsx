import React from 'react'

/**
 * "You Pay" / "You Receive" card (Figma 895:24566 / 895:24588): 140px, 12px label,
 * 32px amount + token pill, then USD value and balance.
 */
export function SwapAmountCard({
  label,
  amount,
  tokenControl,
  usdValue,
  usdAccessory,
  balance,
}: {
  label: string
  amount: React.ReactNode
  tokenControl: React.ReactNode
  usdValue: React.ReactNode
  /** Pay card only: the USD/token toggle next to the USD value. */
  usdAccessory?: React.ReactNode
  balance: React.ReactNode
}) {
  return (
    <section className="flex h-[140px] w-full shrink-0 flex-col items-start gap-[13px] rounded-[20px] border border-solid border-[#1a1a1a] bg-[#0f0f0f] p-5">
      <p className="w-full text-[12px] font-normal leading-3 tracking-[0.12px] text-[#706f6f]">
        {label}
      </p>
      <div className="flex w-full flex-col items-start gap-[10px]">
        <div className="flex w-full items-center justify-between gap-3">
          <div className="min-w-0 flex-1">{amount}</div>
          {tokenControl}
        </div>
        <div className="flex h-6 w-full items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate whitespace-nowrap text-[12px] font-normal leading-3 tracking-[0.12px] text-[#706f6f]">
              {usdValue}
            </span>
            {usdAccessory}
          </div>
          <div className="shrink-0 whitespace-nowrap text-[12px] font-normal leading-3 tracking-[0.12px] text-[#706f6f]">
            {balance}
          </div>
        </div>
      </div>
    </section>
  )
}

/** 32px amount text (Figma 895:24570). */
export const swapAmountTextClass =
  'block w-full min-w-0 truncate bg-transparent text-[32px] font-medium leading-10 tracking-[-0.5px] text-white outline-none placeholder:text-white'
