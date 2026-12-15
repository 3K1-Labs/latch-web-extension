import React from 'react'

import { truncateMiddle } from '../../lib/sendAddress'
import { SendSummaryFactRow } from './SendSummaryFactRow'

/** "My Wallet (8xMe...HsKr)", or just the short address when unnamed. */
export function formatSummaryRecipient(recipientAddress: string, recipientName?: string): string {
  const short = truncateMiddle(recipientAddress, 4, 4)
  const name = recipientName?.trim()
  return name ? `${name} (${short})` : short
}

/** Recipient / Network / Network Fee (Figma 908:19693). */
export function SendSummaryFacts({
  recipientName,
  recipientAddress,
  networkLabel,
  feeDisplay,
}: {
  recipientName?: string
  recipientAddress: string
  networkLabel: string
  feeDisplay: string
}) {
  return (
    <div className="flex w-full flex-col gap-1">
      <SendSummaryFactRow
        label="Recipient"
        value={formatSummaryRecipient(recipientAddress, recipientName)}
      />
      <SendSummaryFactRow label="Network" value={networkLabel} />
      <SendSummaryFactRow label="Network Fee" value={feeDisplay} />
    </div>
  )
}
