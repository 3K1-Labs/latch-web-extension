import React, { useMemo } from 'react'

import type { SmartAccountBalanceRow } from '@latch/types'

import { tokenDisplayName } from '../../lib/sendAddress'
import { SendTokenCard } from './SendTokenCard'

function hasPositiveBalance(amount: string): boolean {
  const n = parseFloat(amount)
  return Number.isFinite(n) && n > 0
}

export function SendTokenList({
  tokens,
  search,
  loading,
  error,
  onSelect,
}: {
  tokens: SmartAccountBalanceRow[]
  search: string
  loading: boolean
  error: string | null
  onSelect: (token: SmartAccountBalanceRow) => void
}) {
  const filtered = useMemo(() => {
    const withBalance = tokens.filter((t) => hasPositiveBalance(t.amount))
    const q = search.trim().toLowerCase()
    if (!q) return withBalance
    return withBalance.filter((t) => {
      const name = tokenDisplayName(t.code).toLowerCase()
      const code = t.code.toLowerCase()
      return name.includes(q) || code.includes(q)
    })
  }, [tokens, search])

  if (loading) {
    return (
      <div className="py-12 text-center text-[14px] leading-[22px] tracking-[0.14px] text-[#706f6f]">
        Loading balances…
      </div>
    )
  }

  if (error) {
    return (
      <div className="py-12 text-center text-[14px] leading-[22px] tracking-[0.14px] text-red-300">
        {error}
      </div>
    )
  }

  if (filtered.length === 0) {
    return (
      <div className="py-12 text-center text-[14px] leading-[22px] tracking-[0.14px] text-[#706f6f]">
        {search.trim() ? `No tokens match "${search}"` : 'No tokens available to send'}
      </div>
    )
  }

  return (
    <div className="flex w-full flex-col gap-3 pb-6">
      <div className="flex w-full items-center justify-between whitespace-nowrap text-[14px] font-normal leading-[22px] tracking-[0.14px] text-[#706f6f]">
        <p>Assets</p>
        <p className="text-right">Wallet Balance</p>
      </div>
      <div className="flex w-full flex-col gap-[10px]">
        {filtered.map((token) => (
          <SendTokenCard key={token.sacContractId} token={token} onSelect={() => onSelect(token)} />
        ))}
      </div>
    </div>
  )
}
