import type {
  BackgroundMessage,
  CreateDepositIntentRequest,
  DepositIntent,
  GetDepositIntentStatusRequest,
  MoonPayWidget,
} from '@latch/types'

import { BackendError } from '../api/client'
import {
  createDepositIntent,
  createMoonPayWidgetUrl,
  fetchDepositIntentStatus,
} from '../api/deposit'
import { openMoonPayWidgetTab } from '../../lib/moonpayWidget'
import { openTransakBuyTab } from '../../lib/transakBuyUrl'
import { resolveAccessToken } from '../api/v1Client'
import { v1AuthWalletForLinkedAccount } from '../cosign/v1AuthWallet'
import { getAccounts } from '../storage'
import type { OkFn } from '../messageResponse'

const FUNDABLE_MODES = new Set(['passkey', 'mnemonic'])

function signedWidgetUrlFromIntent(intent: DepositIntent): string | undefined {
  const raw = intent.widget_url?.trim() || intent.widgetUrl?.trim()
  return raw || undefined
}

export function assertDepositIntent(intent: DepositIntent): DepositIntent {
  const memoId = intent?.memo_id?.trim()
  const poolAddress = intent?.pool_address?.trim()
  const intentId = intent?.intent_id?.trim()
  if (!memoId || !poolAddress || !intentId) {
    throw new BackendError('Deposit intent response missing memo_id, pool_address, or intent_id', {
      status: 502,
      code: 'invalid_deposit_intent',
    })
  }
  const widgetUrl = signedWidgetUrlFromIntent(intent)
  return {
    intent_id: intentId,
    memo_id: memoId,
    pool_address: poolAddress,
    expires_at: intent.expires_at,
    ...(widgetUrl
      ? {
          widget_url: widgetUrl,
          widgetUrl,
        }
      : {}),
  }
}

/**
 * Validate the widget-url response. The link must be an https MoonPay URL; it is
 * returned unchanged because any edit breaks MoonPay's signature.
 */
export function assertMoonPayWidget(widget: MoonPayWidget): {
  widgetUrl: string
  intent: DepositIntent
} {
  const widgetUrl = typeof widget?.widget_url === 'string' ? widget.widget_url.trim() : ''
  let host = ''
  try {
    const parsed = new URL(widgetUrl)
    host = parsed.protocol === 'https:' ? parsed.hostname : ''
  } catch {
    host = ''
  }
  if (!host || !(host === 'moonpay.com' || host.endsWith('.moonpay.com'))) {
    throw new BackendError('Latch API did not return a MoonPay link. MoonPay was not opened.', {
      status: 502,
      code: 'moonpay_missing_widget_url',
    })
  }
  const intent = assertDepositIntent({
    intent_id: widget.intent_id,
    memo_id: widget.memo_id,
    pool_address: widget.pool_address,
    expires_at: widget.expires_at,
  })
  return { widgetUrl, intent: { ...intent, widget_url: widgetUrl, widgetUrl } }
}

export async function tryHandleDepositMessage(
  message: BackgroundMessage,
  sendResponse: (response: unknown) => void,
  ok: OkFn
): Promise<boolean> {
  switch (message.type) {
    case 'CREATE_DEPOSIT_INTENT': {
      const req = message.payload as CreateDepositIntentRequest
      if (req.openMoonPay && req.openTransak) {
        throw new BackendError('Choose a single on-ramp provider', {
          status: 400,
          code: 'fund_provider_conflict',
        })
      }
      if (req.openTransak) {
        const crypto = req.cryptoCurrency
        if (crypto !== 'XLM' && crypto !== 'USDC') {
          throw new BackendError('Transak requires cryptoCurrency XLM or USDC', {
            status: 400,
            code: 'transak_crypto_required',
          })
        }
      }

      const { accounts } = await getAccounts()
      const account = accounts.find((a) => a.id === req.accountId)
      if (!account) {
        throw new BackendError('Account not found', { status: 404, code: 'no_account' })
      }
      if (!FUNDABLE_MODES.has(account.mode)) {
        throw new BackendError('Fund via on-ramp is not available for this account type yet.', {
          status: 400,
          code: 'fund_unsupported_mode',
        })
      }
      const smartAccountAddress = account.smartAccountAddress?.trim()
      if (!smartAccountAddress) {
        throw new BackendError('Account missing smart account address', {
          status: 400,
          code: 'no_smart_account',
        })
      }

      const { wallet } = v1AuthWalletForLinkedAccount(account)
      await resolveAccessToken(wallet)

      if (req.openMoonPay) {
        // The signed link and its intent come from one call; there is no
        // fallback, so an API failure surfaces as an error and MoonPay stays closed.
        const { widgetUrl, intent } = assertMoonPayWidget(
          await createMoonPayWidgetUrl(wallet, smartAccountAddress)
        )
        await openMoonPayWidgetTab(widgetUrl)
        sendResponse(ok(intent))
        return true
      }

      const intent = assertDepositIntent(
        await createDepositIntent(
          wallet,
          smartAccountAddress,
          req.openTransak ? { provider: 'transak', cryptoCurrency: req.cryptoCurrency } : undefined
        )
      )

      if (req.openTransak) {
        const widgetUrl = signedWidgetUrlFromIntent(intent)
        if (!widgetUrl) {
          throw new BackendError(
            'Transak did not return a widget URL. The Latch API must create a Transak session and return widget_url.',
            { code: 'transak_missing_widget_url', status: 400 }
          )
        }
        await openTransakBuyTab({ widgetUrl })
      }

      sendResponse(ok(intent))
      return true
    }
    case 'GET_DEPOSIT_INTENT_STATUS': {
      const req = message.payload as GetDepositIntentStatusRequest
      const { accounts } = await getAccounts()
      const account = accounts.find((a) => a.id === req.accountId)
      if (!account) {
        throw new BackendError('Account not found', { status: 404, code: 'no_account' })
      }
      const { wallet } = v1AuthWalletForLinkedAccount(account)
      const status = await fetchDepositIntentStatus(wallet, req.memoId)
      sendResponse(ok(status))
      return true
    }
    default:
      return false
  }
}
