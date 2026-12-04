import { useCallback, useEffect, useRef, useState } from 'react'

import type {
  BackgroundRequestPayloadByType,
  BackgroundResponseDataByType,
  GetSwapQuoteRequest,
  GetSwapQuoteResponse,
  NetworkFee,
  PrepareSwapTxRequest,
  PrepareSwapTxResponse,
  StoredAccount,
} from '@latch/types'

import { friendlyError, logLatchError, sendToBackground } from '../lib/backgroundClient'
import { formatPreparedNetworkFeeLine, isUserPaidFeeErrorCode } from '../lib/networkFee'
import { reviewedBuildStillValid, type ReviewedFee } from '../lib/reviewedBuild'
import {
  isNoContextRuleError,
  isPrepareSignMissingSetupError,
  isSwapRuleReconfigureError,
} from '../lib/sendTx'
import { swapBuildNeedsSignerReconfigure } from '../lib/swapTx'
import { clearPendingWalletOutcome, writePendingWalletOutcome } from '../../lib/walletOutcome'
import type { Route, Surface } from '../routing/routes'
import {
  shouldApplySwapQuoteRefresh,
  swapConfirmBlocked,
  swapQuoteMatchesDraft,
  swapQuoteRefreshAction,
  swapQuoteRefreshWaitMs,
} from './swapQuoteRefresh'
import type { SwapDraft, SwapQuoteVm, SwapTokenVm } from './swapVm'
import { swapQuotePayloadToVm } from './swapVm'

export type SwapConfirmStep = 'confirm' | 'success' | 'failure'

/**
 * State machine behind Confirm Swap on the swap screen (the separate approve screen is retired):
 * quote refresh near expiry, fee prepare, one-time rule setup when the build reports missing
 * rules (run from a Confirm click via `runRequiredSetup`, never while the user is typing), the
 * reviewed prepare that Confirm signs, and the submit lock that stops a refresh from replacing
 * the quote mid-signing.
 */
export function useSwapConfirmQuote(args: {
  route: Route | string
  surface: Surface
  activeAccount: StoredAccount | undefined
  draft: SwapDraft | null
  step: SwapConfirmStep
  busy: boolean
  resolveSwapToken: (id: string) => SwapTokenVm | undefined
  priceUsdBySymbol: Record<string, number>
}) {
  const { route, surface, activeAccount, draft, step, busy, resolveSwapToken, priceUsdBySymbol } =
    args

  const [quote, setQuote] = useState<SwapQuoteVm | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [prepareNonce, setPrepareNonce] = useState(0)
  /** The fee and age of the prepare the confirm screen is showing (the background holds the prepare). */
  const [reviewed, setReviewed] = useState<ReviewedFee | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)
  /** Last time this confirm visit fetched each quote expiry. */
  const attemptedAtRef = useRef<Map<number, number>>(new Map())
  const entryExpiresRef = useRef<number | null>(null)
  /** Bumped when a refresh starts or this confirm visit ends, so a late response is dropped. */
  const genRef = useRef(0)
  /** Set when Confirm must load a quote for the amount on screen before it can sign. */
  const forceRefreshRef = useRef(false)
  /** True from the moment Confirm starts signing until that attempt settles. */
  const submitLockRef = useRef(false)
  /** The current build needs one-time swap-rule setup before it can be signed. */
  const [setupRequired, setSetupRequired] = useState(false)
  /** Setup already ran for this flow; a build that still needs it is a real failure. */
  const setupAttemptedRef = useRef(false)

  const refreshQuoteForConfirm = useCallback(async (): Promise<SwapQuoteVm> => {
    if (!activeAccount?.id || !draft || !quote) {
      throw new Error('Swap session expired')
    }
    const payToken = resolveSwapToken(draft.payTokenId)
    const receiveToken = resolveSwapToken(draft.receiveTokenId)
    if (!payToken || !receiveToken) throw new Error('Unknown swap token')

    const res = await sendToBackground<GetSwapQuoteRequest, GetSwapQuoteResponse>({
      type: 'GET_SWAP_QUOTE',
      payload: {
        accountId: activeAccount.id,
        assetInId: payToken.id,
        assetOutId: receiveToken.id,
        amountIn: draft.payAmount,
        slippageBps: quote.quotePayload.slippageBps,
        providerId: quote.quotePayload.providerId,
      },
    })
    if (!res.ok || !res.data) throw new Error(friendlyError(res.error) || 'Swap failed.')

    const payUsd = priceUsdBySymbol[payToken.symbol.toUpperCase()]
    const receiveUsd = priceUsdBySymbol[receiveToken.symbol.toUpperCase()]
    return swapQuotePayloadToVm(res.data.quote, payUsd, receiveUsd)
  }, [activeAccount?.id, resolveSwapToken, draft, quote, priceUsdBySymbol])

  const quotePayloadForFee = quote?.quotePayload
  const quoteExpiresAt = quotePayloadForFee?.expiresAtMs
  const onConfirmScreen = route === 'swap' && step === 'confirm'
  const refreshInput =
    onConfirmScreen && quoteExpiresAt != null && quotePayloadForFee
      ? {
          now: Date.now(),
          expiresAt: quoteExpiresAt,
          providerId: quotePayloadForFee.providerId,
          entryExpiresAt: entryExpiresRef.current,
          attemptedAt: attemptedAtRef.current.get(quoteExpiresAt) ?? null,
        }
      : null
  const quoteNeedsRefresh =
    refreshInput != null &&
    (forceRefreshRef.current || swapQuoteRefreshAction(refreshInput) === 'refresh')
  const quoteRemainingMs =
    quoteExpiresAt == null ? Number.POSITIVE_INFINITY : quoteExpiresAt - Date.now()
  const refreshQuoteRef = useRef(refreshQuoteForConfirm)
  refreshQuoteRef.current = refreshQuoteForConfirm

  useEffect(() => {
    if (!onConfirmScreen) {
      entryExpiresRef.current = null
      attemptedAtRef.current.clear()
      forceRefreshRef.current = false
      genRef.current += 1
      return
    }
    if (busy) return
    if (!quoteNeedsRefresh || quoteExpiresAt == null || refreshInput == null) {
      const wait = refreshInput ? swapQuoteRefreshWaitMs(refreshInput) : null
      if (wait != null) {
        const id = window.setTimeout(() => setRefreshTick((n) => n + 1), wait)
        return () => window.clearTimeout(id)
      }
      return
    }
    const gen = ++genRef.current
    if (entryExpiresRef.current == null) entryExpiresRef.current = quoteExpiresAt
    setLoading(true)
    setReviewed(null)
    void refreshQuoteRef
      .current()
      .then((vm) => {
        if (
          !shouldApplySwapQuoteRefresh({
            requestGen: gen,
            currentGen: genRef.current,
            submitting: submitLockRef.current,
          })
        ) {
          return
        }
        forceRefreshRef.current = false
        attemptedAtRef.current.set(quoteExpiresAt, Date.now())
        setQuote(vm)
      })
      .catch((e) => {
        if (
          !shouldApplySwapQuoteRefresh({
            requestGen: gen,
            currentGen: genRef.current,
            submitting: submitLockRef.current,
          })
        ) {
          return
        }
        forceRefreshRef.current = false
        attemptedAtRef.current.set(quoteExpiresAt, Date.now())
        setLoading(false)
        setError(e instanceof Error ? e.message : String(e))
        logLatchError('swap:quote-refresh', e)
      })
    return () => {
      genRef.current += 1
    }
  }, [onConfirmScreen, busy, quoteNeedsRefresh, quoteExpiresAt, refreshTick])

  useEffect(() => {
    if (route !== 'swap' || step !== 'confirm' || !activeAccount?.id || !quotePayloadForFee) {
      // No quote (amount cleared / being re-quoted): nothing is reviewed or loading.
      setLoading(false)
      setReviewed(null)
      setSetupRequired(false)
      return
    }
    if (quoteNeedsRefresh) return
    const preparedExpiresAt = quotePayloadForFee.expiresAtMs
    const account = activeAccount
    let cancelled = false
    setLoading(true)
    setError(null)
    setReviewed(null)

    const prepareOnce = async () => {
      const startedAt = Date.now()
      const res = await sendToBackground<PrepareSwapTxRequest, PrepareSwapTxResponse>({
        type: 'PREPARE_SWAP_TX',
        payload: { accountId: account.id, quote: quotePayloadForFee },
      })
      return { res, startedAt }
    }

    const needsSetup = (res: Awaited<ReturnType<typeof prepareOnce>>['res']): boolean => {
      if (res.ok && res.data) return swapBuildNeedsSignerReconfigure(res.data, account)
      return (
        isNoContextRuleError(res.error) ||
        isSwapRuleReconfigureError(res.error) ||
        (quotePayloadForFee.providerId === 'soroswap' && isPrepareSignMissingSetupError(res.error))
      )
    }

    setSetupRequired(false)
    void (async () => {
      const attempt = await prepareOnce()
      if (cancelled) return
      // Missing rules: Confirm runs the setup from the user's click, then prepares again.
      if (needsSetup(attempt.res)) {
        setLoading(false)
        if (setupAttemptedRef.current) {
          setError('Swap setup did not complete. Try again.')
          setupAttemptedRef.current = false
        } else {
          setSetupRequired(true)
        }
        return
      }
      const { res, startedAt } = attempt
      setLoading(false)
      if (res.ok && res.data) {
        // Still the bundler-only auth path after setup: Confirm would only be refused, forever.
        if (swapBuildNeedsSignerReconfigure(res.data, account)) {
          setError('Swap setup did not complete. Try again.')
          return
        }
        setReviewed({ networkFee: res.data.networkFee ?? null, builtAt: startedAt })
        setupAttemptedRef.current = false
        setNotice(null)
        const line = formatPreparedNetworkFeeLine(res.data)
        if (line) {
          setQuote((prev) =>
            prev && prev.quotePayload.expiresAtMs === preparedExpiresAt
              ? { ...prev, networkFeeLine: line }
              : prev
          )
        }
        return
      }
      if (isUserPaidFeeErrorCode(res.error?.code)) {
        setError(friendlyError(res.error))
      }
    })().catch((e) => {
      if (cancelled) return
      setLoading(false)
      logLatchError('swap:prepare-fee', e)
    })
    return () => {
      cancelled = true
    }
  }, [route, step, activeAccount?.id, quotePayloadForFee, quoteNeedsRefresh, prepareNonce])

  /**
   * One-time swap-rule setup, started by a Confirm click. Settles the pending outcome so a dead
   * popup reopens on the swap screen, then prepares again so the user reviews the real fee.
   */
  const runRequiredSetup = useCallback(async () => {
    const account = activeAccount
    const payload = quote?.quotePayload
    if (!account?.id || !payload || !setupRequired) return
    setSetupRequired(false)
    setLoading(true)
    setError(null)
    const outcomePayload = { draft, quote }
    try {
      if (surface === 'popup') {
        await writePendingWalletOutcome({
          kind: 'swap',
          status: 'in_progress',
          payload: outcomePayload,
        })
      }
      const setup = await sendToBackground<
        BackgroundRequestPayloadByType['RUN_SWAP_RULES_SETUP'],
        BackgroundResponseDataByType['RUN_SWAP_RULES_SETUP']
      >({
        type: 'RUN_SWAP_RULES_SETUP',
        payload: { accountId: account.id, quote: payload, surface, outcomePayload },
      })
      if (!setup.ok || !setup.data) {
        setLoading(false)
        setError(friendlyError(setup.error) || 'Wallet setup failed.')
        return
      }
      // `already_configured`: the build's failure was not about setup, so don't prepare again.
      if (setup.data.result === 'already_configured') {
        setLoading(false)
        setError('Swap setup did not complete. Try again.')
        return
      }
      setupAttemptedRef.current = true
      setNotice('Wallet set up for swaps. Review the fee and confirm.')
      setPrepareNonce((n) => n + 1)
    } catch (e) {
      logLatchError('swap:setup-rules', e)
      setLoading(false)
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      if (surface === 'popup') await clearPendingWalletOutcome().catch(() => undefined)
    }
  }, [activeAccount, quote, draft, surface, setupRequired])

  /** Show `message`, drop the reviewed prepare, and load a fresh quote before Confirm can sign. */
  const refuseStaleQuote = useCallback((message: string) => {
    setNotice(message)
    setReviewed(null)
    forceRefreshRef.current = true
    setRefreshTick((n) => n + 1)
  }, [])

  /** Nothing was signed (fee changed or build expired): show the message and prepare again. */
  const reviewAgain = useCallback((message: string) => {
    setNotice(message)
    setReviewed(null)
    setPrepareNonce((n) => n + 1)
  }, [])

  /**
   * Guards run when Confirm is pressed. False means nothing may be signed from this click: the
   * reason is already on screen and a fresh quote / prepare is loading.
   */
  const checkBeforeConfirm = useCallback((): boolean => {
    if (!quote || !draft) return false
    if (loading || quoteNeedsRefresh || quoteRemainingMs <= 0) {
      if (quoteRemainingMs <= 0) {
        refuseStaleQuote('This quote expired. Review the updated price and fee.')
      }
      return false
    }
    if (
      !swapQuoteMatchesDraft(
        draft.payAmount,
        quote.quotePayload.assetIn.decimals,
        quote.quotePayload.amountInRaw
      )
    ) {
      refuseStaleQuote(
        "The quote doesn't match the amount on screen. Review the updated price and fee."
      )
      return false
    }
    if (reviewed && !reviewedBuildStillValid(reviewed)) {
      // Only the fee quote is old: prepare again, the quote itself is still good.
      reviewAgain('This fee quote expired. Review the updated fee.')
      return false
    }
    return true
  }, [
    quote,
    draft,
    loading,
    quoteNeedsRefresh,
    quoteRemainingMs,
    reviewed,
    refuseStaleQuote,
    reviewAgain,
  ])

  const beginSubmit = useCallback(() => {
    genRef.current += 1
    submitLockRef.current = true
  }, [])

  const endSubmit = useCallback(() => {
    submitLockRef.current = false
  }, [])

  /** A Confirm is already signing: a second click must not start another attempt. */
  const isSubmitting = useCallback(() => submitLockRef.current, [])

  const reset = useCallback(() => {
    setQuote(null)
    setError(null)
    setNotice(null)
    setLoading(false)
    setReviewed(null)
    setPrepareNonce(0)
    setSetupRequired(false)
    setupAttemptedRef.current = false
    attemptedAtRef.current.clear()
    entryExpiresRef.current = null
    forceRefreshRef.current = false
    submitLockRef.current = false
    genRef.current += 1
  }, [])

  const shownNetworkFee: NetworkFee | null = reviewed?.networkFee ?? null

  return {
    quote,
    setQuote,
    reviewed,
    shownNetworkFee,
    loading,
    error,
    notice,
    setNotice,
    confirmBlocked: swapConfirmBlocked({
      remainingMs: quoteRemainingMs,
      refreshing: quoteNeedsRefresh,
      feeLoading: loading,
      feeError: error != null,
    }),
    setupRequired,
    runRequiredSetup,
    checkBeforeConfirm,
    reviewAgain,
    beginSubmit,
    endSubmit,
    isSubmitting,
    reset,
  }
}
