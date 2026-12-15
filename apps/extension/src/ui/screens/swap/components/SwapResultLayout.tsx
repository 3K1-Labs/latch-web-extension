import React from 'react'

import { ResultLayout, ResultPrimaryButton } from '../../../components/ResultLayout'

/** Swap result layout (Figma 897:25005 / 897:25236): shared result layout with "Back to Home". */
export function SwapResultLayout({
  onBackToHome,
  ...rest
}: {
  mascot: React.ReactNode
  title: string
  message: React.ReactNode
  textGapClass: string
  onBack: () => void
  onClose: () => void
  onBackToHome: () => void
}) {
  return (
    <ResultLayout
      {...rest}
      footer={<ResultPrimaryButton label="Back to Home" onClick={onBackToHome} />}
    />
  )
}

/** Formats a quoted receive amount without trailing zeros (max 8 decimals). */
export function formatSwapResultAmount(amount: number): string {
  return amount
    .toFixed(8)
    .replace(/(\.\d*?[1-9])0+$/, '$1')
    .replace(/\.0+$/, '')
}
