import React from 'react'

import { LoadingScreen } from '../../components/LoadingScreen'
import { truncateMiddle } from '../../lib/sendAddress'
import { formatSummaryAmountLine } from './SendSummaryHero'

export function SendTransactionLoadingOverlay({
  amount,
  symbol,
  recipientName,
  recipientAddress,
}: {
  amount: string
  symbol: string
  recipientName?: string
  recipientAddress: string
}) {
  const amountLabel = formatSummaryAmountLine(amount, symbol)
  const addressLabel = `{${truncateMiddle(recipientAddress, 6, 4)}}`
  const recipient = recipientName?.trim() ? `${recipientName.trim()} ${addressLabel}` : addressLabel

  return <LoadingScreen label="Sending..." description={`${amountLabel} to ${recipient}`} />
}
