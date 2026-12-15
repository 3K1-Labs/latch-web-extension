import { truncateMiddle } from '../../lib/sendAddress'
import { formatSummaryAmountLine } from './SendSummaryHero'

/** "Crownz Wallet {0xE643...e16c}", or just "{G...}" when unnamed (Figma 908:19740). */
export function formatResultRecipient(recipientAddress: string, recipientName?: string): string {
  const short = `{${truncateMiddle(recipientAddress, 6, 4)}}`
  const name = recipientName?.trim()
  return name ? `${name} ${short}` : short
}

export function sendSuccessMessage(amount: string, symbol: string, recipient: string): string {
  return `${formatSummaryAmountLine(amount, symbol)} was successfully sent to ${recipient}`
}

export function sendFailureMessage(amount: string, symbol: string, recipient: string): string {
  return `${formatSummaryAmountLine(amount, symbol)} failed to send to ${recipient}`
}
