export type TransactionDetailVm = {
  id: string
  transactionHash: string
  assetCode: string
  iconUrl?: string | null
  /** Unsigned token amount, e.g. "650.00". */
  amount: string
  /** Unsigned USD value, e.g. "$650.00"; null when the token has no price. */
  amountUsd: string | null
  status: 'completed' | 'pending'
  /** Ledger close time of the transaction. */
  createdAt: string
  from: string
  to: string
  networkLabel: string
}
