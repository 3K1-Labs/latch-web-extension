import React from 'react'

import { FailureMascot } from '../../components/ResultMascots'
import type { SwapDraft, SwapQuoteVm, SwapTokenVm } from '../../swap/swapVm'
import { formatSwapResultAmount, SwapResultLayout } from './components/SwapResultLayout'

/**
 * Swap Unsuccessful (Figma 897:25236, mascot 897:25369). The red ✕ bubble (897:25381) sits at
 * 243.5×48 inside the 334px mascot, so it is placed in percentages to scale with it.
 */
export function SwapFailureScreen({
  draft,
  quote,
  resolveSwapToken,
  errorDetail,
  onBack,
  onBackToHome,
}: {
  draft: SwapDraft
  quote: SwapQuoteVm
  resolveSwapToken: (id: string) => SwapTokenVm | undefined
  errorDetail?: string | null
  onBack: () => void
  onBackToHome: () => void
}) {
  const paySymbol = (resolveSwapToken(draft.payTokenId) ?? quote.quotePayload.assetIn).symbol
  const receiveSymbol = (resolveSwapToken(draft.receiveTokenId) ?? quote.quotePayload.assetOut)
    .symbol

  return (
    <SwapResultLayout
      mascot={<FailureMascot badgeLeft="72.9%" badgeTop="14.37%" />}
      title="Swap Unsuccessful!"
      textGapClass="gap-2"
      message={
        <>
          <p className="text-[18px] font-medium leading-[26px] text-[#706f6f]">
            <span>Failed to swap </span>
            <span className="text-white">
              {draft.payAmount.trim() || '0'} {paySymbol}
            </span>
            <span> for </span>
            <span className="text-white">
              {formatSwapResultAmount(quote.receiveAmount)} {receiveSymbol}.
            </span>
          </p>
          {errorDetail?.trim() ? (
            <p className="break-words text-[12px] leading-5 text-[#706f6f]">{errorDetail.trim()}</p>
          ) : null}
        </>
      }
      onBack={onBack}
      onClose={onBackToHome}
      onBackToHome={onBackToHome}
    />
  )
}
