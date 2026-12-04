import React from 'react'

import { SuccessMascot } from '../../components/ResultMascots'
import type { SwapDraft, SwapQuoteVm, SwapTokenVm } from '../../swap/swapVm'
import { formatSwapResultAmount, SwapResultLayout } from './components/SwapResultLayout'

/** Swap Successful (Figma 897:25005, mascot 897:25214). */
export function SwapSuccessScreen({
  draft,
  quote,
  resolveSwapToken,
  onBack,
  onBackToHome,
}: {
  draft: SwapDraft
  quote: SwapQuoteVm
  resolveSwapToken: (id: string) => SwapTokenVm | undefined
  onBack: () => void
  onBackToHome: () => void
}) {
  const paySymbol = (resolveSwapToken(draft.payTokenId) ?? quote.quotePayload.assetIn).symbol
  const receiveSymbol = (resolveSwapToken(draft.receiveTokenId) ?? quote.quotePayload.assetOut)
    .symbol

  return (
    <SwapResultLayout
      mascot={<SuccessMascot />}
      title="Swap Successful!"
      textGapClass="gap-[2.469px]"
      message={
        <p className="w-[303px] max-w-full text-[18px] font-medium leading-[26px] text-[#706f6f]">
          <span>You successfully swapped </span>
          <span className="text-white">
            {draft.payAmount.trim() || '0'} {paySymbol}
          </span>
          <span> for </span>
          <span className="text-white">
            {formatSwapResultAmount(quote.receiveAmount)} {receiveSymbol}.
          </span>
        </p>
      }
      onBack={onBack}
      onClose={onBackToHome}
      onBackToHome={onBackToHome}
    />
  )
}
