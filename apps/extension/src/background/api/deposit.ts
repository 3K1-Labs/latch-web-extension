import type { DepositIntent, DepositOnRampCrypto, DepositStatus, MoonPayWidget } from '@latch/types'

import { getActiveNetwork } from '../network/config'
import { v1FetchForWallet } from './v1Client'
import { withActiveNetwork } from './withActiveNetwork'

export type DepositOnRampProvider = 'transak'

export type CreateDepositIntentOptions = {
  provider?: DepositOnRampProvider
  cryptoCurrency?: DepositOnRampCrypto
}

/**
 * Mint a TTL-bound latch-relayer funding intent for the smart account.
 *
 * Auth: wallet-scope JWT from POST /v1/auth/challenge + /v1/auth/sign-in only.
 * Do not call POST /v1/accounts/register — mobile Fund skips it; ownership is
 * implied by the JWT subject + smart_account_address on this request.
 *
 * MoonPay does not use this route: see {@link createMoonPayWidgetUrl}.
 */
export async function createDepositIntent(
  wallet: string,
  smartAccountAddress: string,
  options?: CreateDepositIntentOptions
): Promise<DepositIntent> {
  const body: Record<string, unknown> = {
    smart_account_address: smartAccountAddress,
  }
  if (options?.provider) {
    body.provider = options.provider
  }
  if (options?.cryptoCurrency) {
    body.crypto_currency = options.cryptoCurrency
  }
  const payload = await withActiveNetwork(body)
  return await v1FetchForWallet<DepositIntent>(wallet, '/v1/accounts/deposit-intent', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export type CreateMoonPayWidgetUrlOptions = {
  /** Locks the amount in the widget. Omit to let the customer enter it there. */
  fiatAmount?: string
  /** ISO 4217 code for `fiatAmount` (e.g. `USD`). Required with `fiatAmount`. */
  fiatCode?: string
}

/**
 * Ask latch-api for a signed MoonPay buy link (POST /v1/on-ramp/moonpay/widget-url).
 *
 * The API holds MoonPay's secret key, signs the link, picks the sandbox or live
 * host to match it, and mints the funding intent (pool address + memo) the
 * purchase pays into. Every call mints a new intent. Same wallet-scope JWT as
 * deposit-intent.
 *
 * `network` is sent so a deployment serving the other network refuses the
 * request instead of handing out a link for the wrong one.
 */
export async function createMoonPayWidgetUrl(
  wallet: string,
  smartAccountAddress: string,
  options?: CreateMoonPayWidgetUrlOptions
): Promise<MoonPayWidget> {
  const body: Record<string, unknown> = {
    smart_account_address: smartAccountAddress,
    network: await getActiveNetwork(),
  }
  const fiatAmount = options?.fiatAmount?.trim()
  if (fiatAmount) {
    const fiatCode = options?.fiatCode?.trim().toUpperCase()
    if (!fiatCode || !/^[A-Z]{3}$/.test(fiatCode)) {
      throw new Error('fiatCode must be a 3-letter currency code when fiatAmount is set')
    }
    body.fiat_amount = fiatAmount
    body.fiat_code = fiatCode
  }
  return await v1FetchForWallet<MoonPayWidget>(wallet, '/v1/on-ramp/moonpay/widget-url', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export async function fetchDepositIntentStatus(
  wallet: string,
  memoId: string
): Promise<DepositStatus> {
  return await v1FetchForWallet<DepositStatus>(
    wallet,
    `/v1/accounts/deposit/status/${encodeURIComponent(memoId)}`,
    { method: 'GET' }
  )
}
