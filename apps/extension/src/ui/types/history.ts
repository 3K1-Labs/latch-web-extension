export type HistoryKind = 'sent' | 'received' | 'deposit' | 'swap'
export type HistoryStatus = 'completed' | 'pending'

export type HistoryItemVm = {
  id: string
  kind: HistoryKind
  asset: string
  assetCode: string
  status: HistoryStatus
  timeLabel: string
  amountLabel: string
  amountUsd: string | null
  iconUrl?: string | null
  transactionHash: string
  createdAt: string
  from: string
  to: string
  /** Which way value moved for this account (from the background row). */
  direction?: 'sent' | 'received'
  /** Set on a swap whose two legs (same tx hash) were paired into one item. */
  swap?: { paid: HistoryItemVm; received: HistoryItemVm }
}

export type HistorySectionVm = {
  title: string
  items: HistoryItemVm[]
}
