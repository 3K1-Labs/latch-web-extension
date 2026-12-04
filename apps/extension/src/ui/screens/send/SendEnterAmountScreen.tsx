import React, { useEffect, useMemo, useState } from 'react'

import type { SmartAccountBalanceRow } from '@latch/types'

import amountDividerUrl from 'url:../../../../assets/send/amount-divider.svg'

import {
  fiatToCrypto,
  hasValidDecimalPlaces,
  isAmountWithinBalance,
  parsePositiveAmount,
} from '../../lib/sendAmount'
import type { SendDraft } from '../../types/send'
import { SendAmountDisplay } from './SendAmountDisplay'
import { SendAmountTokenControls } from './SendAmountTokenControls'
import { SendQuickAmountButtons } from './SendQuickAmountButtons'
import { SendScreenHeader } from './SendScreenHeader'

function hasPositiveBalance(amount: string): boolean {
  const n = parseFloat(amount)
  return Number.isFinite(n) && n > 0
}

/** Enter amount (Figma 908:19182 empty, 908:19380 typing). Amounts are always in the token. */
export function SendEnterAmountScreen({
  draft,
  tokens,
  priceUsd,
  onDraftChange,
  onResolveMaxAmount,
  onBack,
  onNext,
}: {
  surface: 'popup' | 'sidepanel'
  draft: SendDraft
  /** Wallet balances, for the token switcher. */
  tokens: SmartAccountBalanceRow[]
  priceUsd: number | null
  onDraftChange: (patch: Partial<SendDraft>) => void
  /** Balance less the max network fee when this token pays it. Null leaves the amount unchanged. */
  onResolveMaxAmount: (token: SmartAccountBalanceRow) => Promise<string | null>
  onBack: () => void
  onNext: () => void
}) {
  const token = draft.token!

  // A draft restored from an older build may still be in USD: this screen only enters token amounts.
  useEffect(() => {
    if (draft.inputMode !== 'fiat') return
    const crypto = draft.amount ? fiatToCrypto(draft.amount, priceUsd) : ''
    if (draft.amount && crypto == null) return // wait for a price
    onDraftChange({ inputMode: 'crypto', amount: crypto ?? '' })
  }, [draft.inputMode, draft.amount, priceUsd, onDraftChange])

  const cryptoAmount = draft.inputMode === 'crypto' ? draft.amount : ''

  const canContinue = useMemo(() => {
    const n = parsePositiveAmount(cryptoAmount)
    if (n == null) return false
    if (!hasValidDecimalPlaces(cryptoAmount, token.decimals)) return false
    return isAmountWithinBalance(String(n), token.amount)
  }, [cryptoAmount, token.amount, token.decimals])

  const otherTokens = useMemo(
    () =>
      tokens.filter((t) => t.sacContractId !== token.sacContractId && hasPositiveBalance(t.amount)),
    [tokens, token.sacContractId]
  )

  const handlePresetUsd = (usd: number) => {
    if (priceUsd == null || priceUsd <= 0) return
    const crypto = fiatToCrypto(String(usd), priceUsd)
    if (crypto) onDraftChange({ amount: crypto, inputMode: 'crypto' })
  }

  const [maxPending, setMaxPending] = useState(false)

  const handleMax = async () => {
    if (maxPending) return
    setMaxPending(true)
    try {
      const amount = await onResolveMaxAmount(token)
      if (amount != null) onDraftChange({ amount, inputMode: 'crypto' })
    } finally {
      setMaxPending(false)
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col animate-screenIn">
      <SendScreenHeader title={`Select ${token.code}`} onBack={onBack} />

      <div className="mt-[67px] shrink-0">
        <SendAmountDisplay
          amount={cryptoAmount}
          symbol={token.code}
          onAmountChange={(amount) => onDraftChange({ amount, inputMode: 'crypto' })}
        />
      </div>

      <div className="min-h-6 flex-1" />

      <div className="flex shrink-0 flex-col items-center px-[19px]">
        <SendAmountTokenControls
          token={token}
          otherTokens={otherTokens}
          maxDisabled={maxPending}
          onSelectToken={(next) => onDraftChange({ token: next, amount: '', inputMode: 'crypto' })}
          onMax={() => void handleMax()}
        />
        <img src={amountDividerUrl} alt="" className="mt-4 block h-px w-full" aria-hidden />
        <div className="mt-[18px] w-full">
          <SendQuickAmountButtons
            onSelect={handlePresetUsd}
            disabled={priceUsd == null || priceUsd <= 0}
          />
        </div>
      </div>

      <div className="min-h-6 flex-1" />

      {cryptoAmount ? (
        <button
          type="button"
          onClick={onNext}
          disabled={!canContinue}
          className="flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-[100px] bg-white px-6 py-3 text-[16px] font-medium leading-6 text-[#111] disabled:opacity-50"
        >
          Send
        </button>
      ) : (
        <div className="h-12 shrink-0" aria-hidden />
      )}
    </div>
  )
}
