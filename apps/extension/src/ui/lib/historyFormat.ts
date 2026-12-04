import type { SmartAccountTransactionRow } from '@latch/types'

import type { HistoryItemVm, HistorySectionVm } from '../types/history'

export function formatRelativeTime(dateStr?: string): string {
  if (!dateStr) return ''
  const diffMs = Date.now() - new Date(dateStr).getTime()
  const minutes = Math.floor(diffMs / 60_000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days === 1) return '1d ago'
  return `${days}d ago`
}

function dateSectionLabel(dateStr?: string): string {
  if (!dateStr) return 'Unknown'
  const d = new Date(dateStr)
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(today.getDate() - 1)
  if (d.toDateString() === today.toDateString()) return 'Today'
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return d.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })
}

export function mapTransactionToHistoryItem(
  row: SmartAccountTransactionRow,
  iconUrl?: string | null
): HistoryItemVm {
  const asset =
    row.kind === 'swap'
      ? `Swap ${row.assetCode}`
      : row.assetCode === 'XLM'
        ? 'Stellar'
        : row.assetCode
  return {
    id: row.id,
    kind: row.kind,
    asset,
    assetCode: row.assetCode,
    status: row.status,
    timeLabel: formatRelativeTime(row.createdAt),
    amountLabel: row.amountLabel,
    amountUsd: row.amountUsd,
    iconUrl,
    transactionHash: row.transactionHash,
    createdAt: row.createdAt,
    from: row.from,
    to: row.to,
    direction: row.direction,
  }
}

/**
 * History reports a swap as two rows with the same tx hash (the asset paid out and the
 * asset received). Pair them into one item so the UI shows a single swap entry.
 * Unpaired swap rows and all other kinds pass through unchanged, in order.
 */
export function pairSwapLegs(items: HistoryItemVm[]): HistoryItemVm[] {
  const legsByHash = new Map<string, HistoryItemVm[]>()
  for (const it of items) {
    if (it.kind !== 'swap' || !it.transactionHash) continue
    const legs = legsByHash.get(it.transactionHash) ?? []
    legs.push(it)
    legsByHash.set(it.transactionHash, legs)
  }

  const out: HistoryItemVm[] = []
  const emitted = new Set<string>()
  for (const it of items) {
    const legs =
      it.kind === 'swap' && it.transactionHash ? legsByHash.get(it.transactionHash) : null
    const paid = legs?.find((l) => l.direction === 'sent')
    const received = legs?.find((l) => l.direction === 'received')
    if (!legs || !paid || !received) {
      out.push(it)
      continue
    }
    if (emitted.has(it.transactionHash)) continue
    emitted.add(it.transactionHash)
    out.push({
      ...received,
      id: `swap:${it.transactionHash}`,
      status: paid.status === 'pending' || received.status === 'pending' ? 'pending' : 'completed',
      from: paid.from,
      to: received.to,
      swap: { paid, received },
    })
  }
  return out
}

export function groupHistoryItems(items: HistoryItemVm[]): HistorySectionVm[] {
  const map = new Map<string, HistoryItemVm[]>()
  for (const item of items) {
    const label = dateSectionLabel(item.createdAt)
    const group = map.get(label) ?? []
    group.push(item)
    map.set(label, group)
  }
  return Array.from(map.entries()).map(([title, sectionItems]) => ({
    title,
    items: sectionItems,
  }))
}

const usd2 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Detail view of a history item: only fields the history row really has. */
export function buildTransactionDetail(
  item: HistoryItemVm,
  networkLabel: string
): import('../types/transaction-detail').TransactionDetailVm {
  // amountLabel is "+650.00 XLM": drop the sign, then the trailing code.
  let amount = item.amountLabel.replace(/^[+-]\s*/, '').trim()
  const suffix = ` ${item.assetCode}`
  if (amount.endsWith(suffix)) amount = amount.slice(0, -suffix.length).trim()
  const usd = item.amountUsd ? parseFloat(item.amountUsd.replace(/[^0-9.-]/g, '')) : NaN
  return {
    id: item.id,
    transactionHash: item.transactionHash,
    assetCode: item.assetCode,
    iconUrl: item.iconUrl,
    amount,
    amountUsd: Number.isFinite(usd) ? `$${usd2.format(Math.abs(usd))}` : null,
    status: item.status,
    createdAt: item.createdAt,
    from: item.from,
    to: item.to,
    networkLabel,
  }
}

export function iconUrlForCode(
  portfolioRows: { code: string; iconUrl?: string | null }[],
  code: string
): string | null | undefined {
  return portfolioRows.find((r) => r.code === code)?.iconUrl
}
