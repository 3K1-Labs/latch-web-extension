import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { DepositIntent, StoredAccount } from '@latch/types'

const getAccounts = vi.fn()
const resolveAccessToken = vi.fn()
const createDepositIntent = vi.fn()
const fetchDepositIntentStatus = vi.fn()
const createMoonPayWidgetUrl = vi.fn()
const openMoonPayWidgetTab = vi.fn()
const openTransakBuyTab = vi.fn()

vi.mock('../storage', () => ({
  getAccounts: () => getAccounts(),
}))

vi.mock('../api/v1Client', () => ({
  resolveAccessToken: (...args: unknown[]) => resolveAccessToken(...args),
}))

vi.mock('../api/deposit', () => ({
  createDepositIntent: (...args: unknown[]) => createDepositIntent(...args),
  createMoonPayWidgetUrl: (...args: unknown[]) => createMoonPayWidgetUrl(...args),
  fetchDepositIntentStatus: (...args: unknown[]) => fetchDepositIntentStatus(...args),
}))

vi.mock('../../lib/moonpayWidget', () => ({
  openMoonPayWidgetTab: (...args: unknown[]) => openMoonPayWidgetTab(...args),
}))

vi.mock('../../lib/transakBuyUrl', () => ({
  openTransakBuyTab: (...args: unknown[]) => openTransakBuyTab(...args),
}))

vi.mock('../cosign/v1AuthWallet', () => ({
  v1AuthWalletForLinkedAccount: (linked: StoredAccount) => ({
    wallet: linked.smartAccountAddress?.trim() || linked.gAddress?.trim() || '',
    keyType: linked.mode === 'passkey' ? ('passkey' as const) : ('ed25519' as const),
  }),
}))

import { BackendError } from '../api/client'
import { assertDepositIntent, assertMoonPayWidget, tryHandleDepositMessage } from './handlers'

function passkeyAccount(overrides: Partial<StoredAccount> = {}): StoredAccount {
  return {
    id: 'acc-1',
    mode: 'passkey',
    smartAccountAddress: 'CABC123',
    passkeyCredentialId: 'cred',
    createdAt: 0,
    ...overrides,
  }
}

describe('assertDepositIntent', () => {
  it('preserves signed widget URLs', () => {
    const intent = assertDepositIntent({
      intent_id: 'i1',
      memo_id: '99',
      pool_address: 'GPOOL',
      expires_at: '2026-01-01T00:00:00Z',
      widget_url: 'https://buy.moonpay.com?apiKey=x&signature=sig',
    })
    expect(intent.widget_url).toContain('signature=sig')
    expect(intent.widgetUrl).toContain('signature=sig')
  })

  it('rejects malformed intents', () => {
    expect(() =>
      assertDepositIntent({
        intent_id: '',
        memo_id: '1',
        pool_address: 'G',
        expires_at: '',
      })
    ).toThrow(/missing memo_id/)
  })
})

describe('assertMoonPayWidget', () => {
  const base = {
    intent_id: 'i1',
    memo_id: '1',
    pool_address: 'GPOOL',
    expires_at: '2026-12-15T12:00:00Z',
  }

  it('keeps the signed URL byte for byte', () => {
    const url = 'https://buy.moonpay.com?apiKey=pk_test_x&walletAddressTag=1&signature=a%2Fb%3D'
    expect(assertMoonPayWidget({ ...base, widget_url: url }).widgetUrl).toBe(url)
  })

  it.each([
    '',
    'not a url',
    'http://buy.moonpay.com/?signature=x',
    'https://evil.example/?signature=x',
    'https://moonpay.com.evil.example/?signature=x',
  ])('rejects %j', (widget_url) => {
    expect(() => assertMoonPayWidget({ ...base, widget_url })).toThrow(
      expect.objectContaining({ code: 'moonpay_missing_widget_url' })
    )
  })

  it('rejects a response missing the intent fields', () => {
    expect(() =>
      assertMoonPayWidget({ ...base, memo_id: '', widget_url: 'https://buy.moonpay.com/?s=1' })
    ).toThrow(/missing memo_id/)
  })
})

describe('tryHandleDepositMessage', () => {
  beforeEach(() => {
    getAccounts.mockReset()
    resolveAccessToken.mockResolvedValue('tok')
    createDepositIntent.mockReset()
    createMoonPayWidgetUrl.mockReset()
    openMoonPayWidgetTab.mockReset()
    openMoonPayWidgetTab.mockResolvedValue(undefined)
    openTransakBuyTab.mockReset()
    openTransakBuyTab.mockResolvedValue(undefined)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('rejects unknown accounts', async () => {
    getAccounts.mockResolvedValue({ accounts: [], activeAccountId: undefined })
    await expect(
      tryHandleDepositMessage(
        { type: 'CREATE_DEPOSIT_INTENT', payload: { accountId: 'missing' } },
        vi.fn(),
        (data) => ({ ok: true, data })
      )
    ).rejects.toMatchObject({ code: 'no_account' } satisfies Partial<BackendError>)
  })

  it('rejects multisig accounts', async () => {
    getAccounts.mockResolvedValue({
      accounts: [passkeyAccount({ mode: 'multisig', smartAccountAddress: 'CMULTI' })],
      activeAccountId: 'acc-1',
    })
    await expect(
      tryHandleDepositMessage(
        { type: 'CREATE_DEPOSIT_INTENT', payload: { accountId: 'acc-1' } },
        vi.fn(),
        (data) => ({ ok: true, data })
      )
    ).rejects.toMatchObject({ code: 'fund_unsupported_mode' } satisfies Partial<BackendError>)
  })

  it('rejects accounts missing a smart account address', async () => {
    getAccounts.mockResolvedValue({
      accounts: [passkeyAccount({ smartAccountAddress: undefined })],
      activeAccountId: 'acc-1',
    })
    await expect(
      tryHandleDepositMessage(
        { type: 'CREATE_DEPOSIT_INTENT', payload: { accountId: 'acc-1' } },
        vi.fn(),
        (data) => ({ ok: true, data })
      )
    ).rejects.toMatchObject({ code: 'no_smart_account' } satisfies Partial<BackendError>)
  })

  const SIGNED = 'https://buy.moonpay.com/?apiKey=pk_test_x&walletAddress=GPOOL&signature=a%2Bb%3D'

  function moonPayMessage() {
    return {
      type: 'CREATE_DEPOSIT_INTENT' as const,
      payload: { accountId: 'acc-1', openMoonPay: true },
    }
  }

  it('opens the signed widget-url link unchanged and returns its intent', async () => {
    getAccounts.mockResolvedValue({ accounts: [passkeyAccount()], activeAccountId: 'acc-1' })
    createMoonPayWidgetUrl.mockResolvedValue({
      widget_url: SIGNED,
      intent_id: 'i1',
      memo_id: '12345',
      pool_address: 'GPOOL',
      expires_at: '2026-12-15T12:00:00Z',
    })

    const sendResponse = vi.fn()
    await tryHandleDepositMessage(moonPayMessage(), sendResponse, (data) => ({ ok: true, data }))

    expect(createMoonPayWidgetUrl).toHaveBeenCalledWith('CABC123', 'CABC123')
    expect(createDepositIntent).not.toHaveBeenCalled()
    expect(openMoonPayWidgetTab).toHaveBeenCalledWith(SIGNED)
    expect(sendResponse).toHaveBeenCalledWith({
      ok: true,
      data: expect.objectContaining({
        memo_id: '12345',
        pool_address: 'GPOOL',
        widget_url: SIGNED,
      }),
    })
  })

  it('does not open MoonPay when the widget-url call fails', async () => {
    getAccounts.mockResolvedValue({ accounts: [passkeyAccount()], activeAccountId: 'acc-1' })
    createMoonPayWidgetUrl.mockRejectedValue(
      new BackendError('smart_account_address is not registered to the caller', {
        status: 400,
        code: 'VALIDATION_ERROR',
      })
    )

    await expect(
      tryHandleDepositMessage(moonPayMessage(), vi.fn(), (data) => ({ ok: true, data }))
    ).rejects.toMatchObject({ status: 400, message: expect.stringMatching(/not registered/) })
    expect(openMoonPayWidgetTab).not.toHaveBeenCalled()
    expect(createDepositIntent).not.toHaveBeenCalled()
  })

  it('does not open MoonPay when the API returns no widget_url', async () => {
    getAccounts.mockResolvedValue({ accounts: [passkeyAccount()], activeAccountId: 'acc-1' })
    createMoonPayWidgetUrl.mockResolvedValue({
      intent_id: 'i1',
      memo_id: '12345',
      pool_address: 'GPOOL',
      expires_at: '2026-12-15T12:00:00Z',
    })

    await expect(
      tryHandleDepositMessage(moonPayMessage(), vi.fn(), (data) => ({ ok: true, data }))
    ).rejects.toMatchObject({ code: 'moonpay_missing_widget_url' } satisfies Partial<BackendError>)
    expect(openMoonPayWidgetTab).not.toHaveBeenCalled()
  })

  it('opens Transak with backend widget_url and forwards provider options', async () => {
    getAccounts.mockResolvedValue({
      accounts: [passkeyAccount()],
      activeAccountId: 'acc-1',
    })
    const intent: DepositIntent = {
      intent_id: 'i1',
      memo_id: '12345',
      pool_address: 'GPOOL',
      expires_at: '2026-01-01T00:00:00Z',
      widget_url: 'https://global-stg.transak.com?sessionId=abc',
    }
    createDepositIntent.mockResolvedValue(intent)

    const sendResponse = vi.fn()
    await tryHandleDepositMessage(
      {
        type: 'CREATE_DEPOSIT_INTENT',
        payload: { accountId: 'acc-1', openTransak: true, cryptoCurrency: 'USDC' },
      },
      sendResponse,
      (data) => ({ ok: true, data })
    )

    expect(createDepositIntent).toHaveBeenCalledWith('CABC123', 'CABC123', {
      provider: 'transak',
      cryptoCurrency: 'USDC',
    })
    expect(openTransakBuyTab).toHaveBeenCalledWith({
      widgetUrl: 'https://global-stg.transak.com?sessionId=abc',
    })
    expect(openMoonPayWidgetTab).not.toHaveBeenCalled()
    expect(sendResponse).toHaveBeenCalledWith({
      ok: true,
      data: expect.objectContaining({ memo_id: '12345' }),
    })
  })

  it('rejects Transak when widget_url is missing', async () => {
    getAccounts.mockResolvedValue({
      accounts: [passkeyAccount()],
      activeAccountId: 'acc-1',
    })
    createDepositIntent.mockResolvedValue({
      intent_id: 'i1',
      memo_id: '12345',
      pool_address: 'GPOOL',
      expires_at: '2026-01-01T00:00:00Z',
    })

    await expect(
      tryHandleDepositMessage(
        {
          type: 'CREATE_DEPOSIT_INTENT',
          payload: { accountId: 'acc-1', openTransak: true, cryptoCurrency: 'XLM' },
        },
        vi.fn(),
        (data) => ({ ok: true, data })
      )
    ).rejects.toMatchObject({ code: 'transak_missing_widget_url' } satisfies Partial<BackendError>)
    expect(openTransakBuyTab).not.toHaveBeenCalled()
  })

  it('rejects Transak without cryptoCurrency', async () => {
    getAccounts.mockResolvedValue({
      accounts: [passkeyAccount()],
      activeAccountId: 'acc-1',
    })

    await expect(
      tryHandleDepositMessage(
        {
          type: 'CREATE_DEPOSIT_INTENT',
          payload: { accountId: 'acc-1', openTransak: true },
        },
        vi.fn(),
        (data) => ({ ok: true, data })
      )
    ).rejects.toMatchObject({ code: 'transak_crypto_required' } satisfies Partial<BackendError>)
    expect(createDepositIntent).not.toHaveBeenCalled()
  })
})
