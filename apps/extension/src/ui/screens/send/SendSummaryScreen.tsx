import React, { useEffect, useMemo, useState } from 'react'

import type { BuildSendTxResponse } from '@latch/types'

import { friendlyError } from '../../lib/backgroundClient'
import { formatNetworkFeeLine, isUserPaidFeeErrorCode } from '../../lib/networkFee'
import { fiatToCrypto } from '../../lib/sendAmount'
import { SEND_SETUP_FAILED_CODE, type FetchSendFeeEstimate, type SendDraft } from '../../types/send'
import { SendSummaryFacts } from './SendSummaryFacts'
import { SendScreenHeader } from './SendScreenHeader'
import { SendSummaryHero } from './SendSummaryHero'
import { SendSummarySubmitButton } from './SendSummarySubmitButton'
import { SendTransactionLoadingOverlay } from './SendTransactionLoadingOverlay'

export function SendSummaryScreen({
  draft,
  priceUsd,
  networkLabel,
  sendProgressLabel,
  sendError,
  submitLabel,
  onBack,
  onSend,
  feeEstimateKey = 0,
  onFetchFeeEstimate,
  onReviewedBuild,
}: {
  surface: 'popup' | 'sidepanel'
  draft: SendDraft
  priceUsd: number | null
  networkLabel: string
  sendProgressLabel: string | null
  sendError: string | null
  submitLabel?: string
  onBack: () => void
  onSend: () => void
  feeEstimateKey?: number
  onFetchFeeEstimate: FetchSendFeeEstimate
  /** The build the user is reviewing (the one Confirm signs). Null while a new estimate runs. */
  onReviewedBuild: (build: BuildSendTxResponse | null) => void
}) {
  const token = draft.token!
  const isSending = sendProgressLabel != null

  const cryptoAmount = useMemo(() => {
    if (draft.inputMode === 'crypto') return draft.amount
    return fiatToCrypto(draft.amount, priceUsd) ?? '0'
  }, [draft.amount, draft.inputMode, priceUsd])

  const [feeDisplay, setFeeDisplay] = useState('—')
  const [feeEstimating, setFeeEstimating] = useState(true)
  /** User-paid fee error from the estimate: the send would be refused, so block it here. */
  const [feeError, setFeeError] = useState<string | null>(null)
  /** One-time wallet setup failed (e.g. the passkey prompt was dismissed): offer a retry. */
  const [setupFailed, setSetupFailed] = useState(false)
  const [retryKey, setRetryKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    setFeeEstimating(true)
    setFeeError(null)
    setSetupFailed(false)
    setFeeDisplay('—')
    onReviewedBuild(null)
    void onFetchFeeEstimate({
      onSettingUp: () => {
        if (!cancelled) setFeeDisplay('Setting up your wallet…')
      },
    }).then((res) => {
      if (cancelled) return
      setFeeEstimating(false)
      if (!res) return
      if (!res.ok) {
        if (res.error.code === SEND_SETUP_FAILED_CODE) setSetupFailed(true)
        if (isUserPaidFeeErrorCode(res.error.code) || res.error.code === SEND_SETUP_FAILED_CODE) {
          setFeeError(friendlyError(res.error))
        }
        return
      }
      onReviewedBuild(res.data)
      const build = res.data
      const maxFee = formatNetworkFeeLine(build.networkFee)
      if (maxFee) {
        setFeeDisplay(maxFee)
        return
      }
      const label = build.feeLabel ?? 'Fast'
      const xlm = build.estimatedFeeXlm ?? '—'
      const usd = build.estimatedFeeUsd ? ` ($${build.estimatedFeeUsd})` : ''
      setFeeDisplay(`${label} | ${xlm} XLM${usd}`)
    })
    return () => {
      cancelled = true
    }
  }, [onFetchFeeEstimate, onReviewedBuild, feeEstimateKey, retryKey])

  const errorMessage = sendError ?? feeError

  return (
    <div className="relative flex min-h-0 flex-1 flex-col animate-screenIn">
      <SendScreenHeader title="Summary" onBack={onBack} backDisabled={isSending} />

      <div className="mt-7 flex min-h-0 flex-1 flex-col overflow-y-auto">
        <SendSummaryHero token={token} amount={cryptoAmount} priceUsd={priceUsd} />
        <div className="mt-[45px]">
          <SendSummaryFacts
            recipientName={draft.recipientName}
            recipientAddress={draft.recipientAddress}
            networkLabel={networkLabel}
            feeDisplay={feeDisplay}
          />
        </div>
        {errorMessage && !isSending ? (
          <p className="mt-3 w-full text-center text-[14px] leading-[22px] tracking-[0.14px] text-red-300">
            {errorMessage}
          </p>
        ) : null}
      </div>

      <div className="mt-4 shrink-0">
        <SendSummarySubmitButton
          loading={isSending}
          disabled={feeEstimating || (feeError != null && !setupFailed)}
          onSend={setupFailed ? () => setRetryKey((n) => n + 1) : onSend}
          label={setupFailed ? 'Try again' : submitLabel}
        />
      </div>

      {isSending ? (
        <SendTransactionLoadingOverlay
          amount={cryptoAmount}
          symbol={token.code}
          recipientName={draft.recipientName}
          recipientAddress={draft.recipientAddress}
        />
      ) : null}
    </div>
  )
}
