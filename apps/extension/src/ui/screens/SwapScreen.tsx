import React, { useEffect, useMemo, useRef, useState } from 'react'

import type { GetSwapQuoteRequest, GetSwapQuoteResponse } from '@latch/types'

import type { SwapDraft, SwapQuoteVm, SwapTokenVm } from '../swap/swapVm'
import {
  formatCompactAmount,
  parseBalanceAmount,
  truncateAddress,
  pickDefaultReceiveTokenId,
  swapQuotePayloadToVm,
  toPositiveNumberOrNull,
} from '../swap/swapVm'
import { cancelBackgroundRequest, friendlyError, sendToBackground } from '../lib/backgroundClient'
import { createRequestId, shouldApplyBackgroundResult } from '../lib/requestSession'
import { HistoryHeader } from './history/HistoryHeader'
import { SwapAmountCard, swapAmountTextClass } from './swap/components/SwapAmountCard'
import { SwapPrimaryButton, SwapSummary } from './swap/components/SwapSummary'
import { SwapSwitchButton } from './swap/components/SwapSwitchButton'
import { SwapTokenDropdown } from './swap/components/SwapTokenDropdown'
import { SwapUsdToggle } from './swap/components/SwapUsdToggle'

const QUOTE_DEBOUNCE_MS = 400

/** "$0" when empty, "<$0.01" for dust, "$200" / "$19.98" otherwise; "$--" with no price. */
function formatUsd(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '$--'
  if (value === 0) return '$0'
  if (value < 0.01) return '<$0.01'
  return `$${value.toLocaleString('en-US', { maximumFractionDigits: 2 })}`
}

/** "19.980000" -> "19.98"; leaves "1.20K" style values alone. */
function trimZeros(text: string): string {
  return /^\d+\.\d+$/.test(text) ? text.replace(/\.?0+$/, '') : text
}

/** USD -> token amount string, trimmed to the token's precision (max 7, Stellar's limit). */
function usdToTokenAmount(usdText: string, priceUsd: number, decimals: number): string {
  const usd = toPositiveNumberOrNull(usdText)
  if (usd === null || !(priceUsd > 0)) return ''
  return (usd / priceUsd)
    .toFixed(Math.min(Math.max(decimals, 0), 7))
    .replace(/(\.\d*?[1-9])0+$/, '$1')
    .replace(/\.0+$/, '')
}

/**
 * Swap screen (Figma 895:22985 empty, 895:24618 with a quote). Confirm Swap signs from here: the
 * parent runs the reviewed-prepare state machine (`useSwapConfirmQuote`) on the quote this screen
 * reports through `onQuoteChange`, and shows that quote back via `quote`.
 */
export function SwapScreen({
  accountId,
  accountAddress,
  initialState,
  onBack,
  payTokenCatalog,
  receiveTokenCatalog,
  preferredReceiveTokenIds,
  tokenPriceUsdBySymbol,
  quote,
  onQuoteChange,
  feeLoading = false,
  confirmBlocked = false,
  setupRequired = false,
  busy = false,
  statusMessage = null,
  errorMessage = null,
  onConfirm,
  onRunSetup,
}: {
  surface: 'popup' | 'sidepanel'
  accountId: string
  accountAddress?: string
  initialState?: SwapDraft
  onBack: () => void
  payTokenCatalog: SwapTokenVm[]
  receiveTokenCatalog: SwapTokenVm[]
  preferredReceiveTokenIds?: string[]
  tokenPriceUsdBySymbol?: Record<string, number>
  /** The quote Confirm would sign (fee line filled in once the build is prepared). */
  quote: SwapQuoteVm | null
  /** Reports the loaded quote for the amount on screen, or null while there is none. */
  onQuoteChange: (quote: SwapQuoteVm | null, draft: SwapDraft) => void
  feeLoading?: boolean
  confirmBlocked?: boolean
  /** The build needs one-time swap-rule setup: Confirm runs it (from the click) first. */
  setupRequired?: boolean
  busy?: boolean
  /** Neutral notice from the confirm flow (e.g. the fee changed, review again). */
  statusMessage?: string | null
  /** Fee prepare / setup error: Confirm stays blocked while it shows. */
  errorMessage?: string | null
  onConfirm: () => void
  onRunSetup: () => void
}) {
  const defaultPayId = payTokenCatalog[0]?.id ?? ''
  const defaultReceiveId = pickDefaultReceiveTokenId(
    defaultPayId,
    receiveTokenCatalog,
    preferredReceiveTokenIds
  )

  const [payTokenId, setPayTokenId] = useState(initialState?.payTokenId ?? defaultPayId)
  const [receiveTokenId, setReceiveTokenId] = useState(
    initialState?.receiveTokenId ?? defaultReceiveId
  )
  const [payAmount, setPayAmount] = useState(initialState?.payAmount ?? '')
  // Not shown in the redesign; kept so the draft round-trips unchanged.
  const useExchangeBalance = initialState?.useExchangeBalance ?? false
  /** Pay input in USD (converted to the token amount the quote uses) instead of token units. */
  const [usdMode, setUsdMode] = useState(false)
  const [usdInput, setUsdInput] = useState('')
  const [quoteLoading, setQuoteLoading] = useState(false)
  const [quoteError, setQuoteError] = useState<string | null>(null)
  const [previewQuote, setPreviewQuote] = useState<SwapQuoteVm | null>(null)

  const payToken = useMemo(
    () => payTokenCatalog.find((t) => t.id === payTokenId) ?? payTokenCatalog[0],
    [payTokenId, payTokenCatalog]
  )
  const receiveToken = useMemo(
    () =>
      receiveTokenCatalog.find((t) => t.id === receiveTokenId) ??
      receiveTokenCatalog.find((t) => t.id !== payToken?.id) ??
      receiveTokenCatalog[0],
    [receiveTokenId, receiveTokenCatalog, payToken?.id]
  )

  const payN = toPositiveNumberOrNull(payAmount)
  const payBalance = payToken ? parseBalanceAmount(payToken.balance) : 0
  const receiveBalance = receiveToken ? parseBalanceAmount(receiveToken.balance) : 0
  const insufficientBalance = payN !== null && payN > payBalance
  const hasQuote =
    payN !== null && payN > 0 && !insufficientBalance && previewQuote !== null && !quoteLoading

  const draft: SwapDraft = useMemo(
    () => ({
      payTokenId: payToken?.id ?? payTokenId,
      receiveTokenId: receiveToken?.id ?? receiveTokenId,
      payAmount,
      useExchangeBalance,
      approved: hasQuote,
    }),
    [hasQuote, payAmount, payToken, payTokenId, receiveToken, receiveTokenId, useExchangeBalance]
  )

  const quoteRequestKey = useMemo(() => {
    if (!payToken || !receiveToken || payN === null || payN <= 0) return null
    return `${accountId}|${payToken.id}|${receiveToken.id}|${payAmount}`
  }, [accountId, payAmount, payN, payToken, receiveToken])

  const quoteSeqRef = useRef(0)
  const quoteRequestIdRef = useRef<string | null>(null)

  useEffect(() => {
    if (!quoteRequestKey || !payToken || !receiveToken) {
      if (quoteRequestIdRef.current) {
        void cancelBackgroundRequest(quoteRequestIdRef.current)
        quoteRequestIdRef.current = null
      }
      setPreviewQuote(null)
      setQuoteError(null)
      setQuoteLoading(false)
      return
    }

    const seq = ++quoteSeqRef.current
    setQuoteLoading(true)
    setQuoteError(null)

    const timer = setTimeout(() => {
      if (quoteRequestIdRef.current) {
        void cancelBackgroundRequest(quoteRequestIdRef.current)
      }
      const requestId = createRequestId()
      quoteRequestIdRef.current = requestId

      void (async () => {
        try {
          const res = await sendToBackground<GetSwapQuoteRequest, GetSwapQuoteResponse>({
            type: 'GET_SWAP_QUOTE',
            payload: {
              accountId,
              assetInId: payToken.id,
              assetOutId: receiveToken.id,
              amountIn: payAmount,
              requestId,
            },
          })
          if (seq !== quoteSeqRef.current) return
          if (
            !shouldApplyBackgroundResult({
              currentId: quoteRequestIdRef.current,
              responseId: requestId,
              error: res.error,
            })
          ) {
            return
          }
          if (!res.ok || !res.data) {
            setPreviewQuote(null)
            setQuoteError(friendlyError(res.error))
            return
          }
          const payUsd = tokenPriceUsdBySymbol?.[payToken.symbol.toUpperCase()]
          const receiveUsd = tokenPriceUsdBySymbol?.[receiveToken.symbol.toUpperCase()]
          setPreviewQuote(swapQuotePayloadToVm(res.data.quote, payUsd, receiveUsd))
          setQuoteError(null)
        } catch (e) {
          if (seq !== quoteSeqRef.current) return
          setPreviewQuote(null)
          setQuoteError(e instanceof Error ? e.message : String(e))
        } finally {
          if (seq === quoteSeqRef.current && quoteRequestIdRef.current === requestId) {
            setQuoteLoading(false)
          }
        }
      })()
    }, QUOTE_DEBOUNCE_MS)

    return () => {
      clearTimeout(timer)
      if (quoteRequestIdRef.current) {
        void cancelBackgroundRequest(quoteRequestIdRef.current)
        quoteRequestIdRef.current = null
      }
    }
  }, [accountId, payAmount, payToken, quoteRequestKey, receiveToken, tokenPriceUsdBySymbol])

  // Hand the loaded quote (or its absence) to the confirm state machine with the matching draft.
  useEffect(() => {
    onQuoteChange(hasQuote ? previewQuote : null, draft)
  }, [hasQuote, previewQuote, draft, onQuoteChange])

  const payUsdPrice = payToken ? tokenPriceUsdBySymbol?.[payToken.symbol.toUpperCase()] : undefined
  const receiveUsdPrice = receiveToken
    ? tokenPriceUsdBySymbol?.[receiveToken.symbol.toUpperCase()]
    : undefined
  const canUseUsd = payUsdPrice != null && payUsdPrice > 0

  // In USD mode the token amount follows the USD input and the current price.
  useEffect(() => {
    if (!usdMode || !payToken || !canUseUsd) return
    setPayAmount(usdToTokenAmount(usdInput, payUsdPrice!, payToken.decimals))
  }, [usdMode, usdInput, payUsdPrice, canUseUsd, payToken])

  const payUsdValue = payN === null ? 0 : payUsdPrice == null ? null : payN * payUsdPrice
  const shownQuote = hasQuote ? quote : null
  const receiveAmount = shownQuote?.receiveAmount ?? null
  const receiveUsdValue =
    receiveAmount === null ? 0 : receiveUsdPrice == null ? null : receiveAmount * receiveUsdPrice
  const receiveDisplayAmount = quoteLoading
    ? '…'
    : receiveAmount === null
      ? '0'
      : trimZeros(formatCompactAmount(receiveAmount, 6))

  const handleSwapTokens = () => {
    setPayTokenId(receiveTokenId)
    setReceiveTokenId(payTokenId)
  }

  const handleSelectPay = (tokenId: string) => {
    if (tokenId === payTokenId) return
    if (tokenId === receiveTokenId) handleSwapTokens()
    else setPayTokenId(tokenId)
  }

  const handleSelectReceive = (tokenId: string) => {
    if (tokenId === receiveTokenId) return
    if (tokenId === payTokenId) handleSwapTokens()
    else setReceiveTokenId(tokenId)
  }

  const toggleUsdMode = () => {
    if (usdMode) {
      setUsdMode(false)
      return
    }
    if (!canUseUsd) return
    setUsdInput(payN === null ? '' : (payN * payUsdPrice!).toFixed(2).replace(/\.00$/, ''))
    setUsdMode(true)
  }

  const useMaxBalance = () => {
    if (!payToken) return
    setUsdMode(false)
    setPayAmount(payToken.balance)
  }

  const showConfirm = payN !== null && payN > 0
  const confirmEnabled =
    shownQuote !== null && !busy && (setupRequired ? !feeLoading : !confirmBlocked)
  const address = accountAddress?.trim() ?? ''
  const shortAddress = address ? truncateAddress(address, 6, 6) : '—'
  const networkFeeText =
    feeLoading || !shownQuote ? '…' : shownQuote.networkFeeLine.replace(/^~\s*/, '')

  if (!payToken || !receiveToken) {
    return (
      <div className="p-4 text-sm text-muted">
        No swappable tokens in this account yet.
        <button type="button" className="mt-4 block text-primary" onClick={onBack}>
          Back
        </button>
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <HistoryHeader title="Swap Tokens" onBack={onBack} />

      {/* Figma: header ends at 88, You Pay at 146, You Receive 11px below; switch straddles the gap. */}
      <div className="relative mt-[58px] flex w-full shrink-0 flex-col gap-[11px]">
        <SwapAmountCard
          label="You Pay"
          amount={
            <input
              inputMode="decimal"
              value={usdMode ? usdInput : payAmount}
              onChange={(e) =>
                usdMode ? setUsdInput(e.target.value) : setPayAmount(e.target.value)
              }
              placeholder={usdMode ? '$0' : '0'}
              aria-label={usdMode ? 'Amount to pay in USD' : 'Amount to pay'}
              className={swapAmountTextClass}
            />
          }
          tokenControl={
            <SwapTokenDropdown
              label="You pay"
              token={payToken}
              tokens={payTokenCatalog}
              onSelect={handleSelectPay}
            />
          }
          usdValue={
            usdMode ? `${payAmount.trim() || '0'} ${payToken.symbol}` : formatUsd(payUsdValue)
          }
          usdAccessory={
            <SwapUsdToggle usdMode={usdMode} disabled={!canUseUsd} onToggle={toggleUsdMode} />
          }
          balance={
            <button
              type="button"
              onClick={useMaxBalance}
              disabled={payBalance <= 0}
              aria-label={`Balance ${payToken.balance} ${payToken.symbol}, use max`}
            >
              Balance: {formatCompactAmount(payBalance, 2)} {payToken.symbol}
            </button>
          }
        />

        <SwapSwitchButton
          onClick={handleSwapTokens}
          className="absolute left-[calc(50%-1px)] top-[125px] z-10 -translate-x-1/2"
        />

        <SwapAmountCard
          label="You Receive"
          amount={
            <span
              className={[swapAmountTextClass, quoteLoading ? 'text-[#706f6f]' : ''].join(' ')}
              aria-live="polite"
            >
              {receiveDisplayAmount}
            </span>
          }
          tokenControl={
            <SwapTokenDropdown
              label="You receive"
              token={receiveToken}
              tokens={receiveTokenCatalog}
              onSelect={handleSelectReceive}
            />
          }
          usdValue={formatUsd(receiveUsdValue)}
          balance={
            <>
              Balance: {formatCompactAmount(receiveBalance, 2)} {receiveToken.symbol}
            </>
          }
        />
      </div>

      {shownQuote ? (
        <div className="mt-10">
          <SwapSummary
            gasAccount={shortAddress}
            networkFee={networkFeeText}
            provider={shownQuote.provider}
            receiveAddress={shortAddress}
          />
        </div>
      ) : null}

      {insufficientBalance ? (
        <p className="mt-4 text-center text-xs text-red-400">Insufficient balance</p>
      ) : null}
      {quoteError ? <p className="mt-4 text-center text-xs text-red-400">{quoteError}</p> : null}
      {errorMessage && shownQuote ? (
        <p className="mt-4 text-center text-xs text-red-400">{errorMessage}</p>
      ) : null}
      {statusMessage && shownQuote && !errorMessage ? (
        <p className="mt-4 text-center text-xs text-[#a09f9f]">{statusMessage}</p>
      ) : null}

      {showConfirm ? (
        <div className="mt-[42px]">
          <SwapPrimaryButton
            label="Confirm Swap"
            disabled={!confirmEnabled}
            onClick={() => (setupRequired ? onRunSetup() : onConfirm())}
          />
        </div>
      ) : null}
    </div>
  )
}
