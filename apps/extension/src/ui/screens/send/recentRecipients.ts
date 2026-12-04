import type { HistoryItemVm } from '../../types/history'
import { isValidStellarRecipient } from '../../lib/sendAddress'

/** Newest-first unique recipients of this account's outgoing sends (swaps excluded). */
export function recentSendRecipients(items: HistoryItemVm[], limit = 3): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const item of items) {
    if (item.swap || item.kind === 'swap') continue
    const sent = item.direction ? item.direction === 'sent' : item.kind === 'sent'
    if (!sent) continue
    const to = item.to?.trim()
    if (!to || seen.has(to) || !isValidStellarRecipient(to)) continue
    seen.add(to)
    out.push(to)
    if (out.length >= limit) break
  }
  return out
}

/** The user's own wallets on this network, keyed by address, so a recent send to one shows its label. */
export function ownWalletNamesByAddress(
  accounts: ReadonlyArray<{ label?: string; smartAccountAddress?: string }>
): Record<string, string> {
  const map: Record<string, string> = {}
  for (const a of accounts) {
    const label = a.label?.trim()
    if (label && a.smartAccountAddress) map[a.smartAccountAddress] = label
  }
  return map
}
