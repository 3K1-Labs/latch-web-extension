import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { Network } from '@latch/types'

const v1FetchForWallet = vi.fn()
const getActiveNetwork = vi.fn(async (): Promise<Network> => 'testnet')

vi.mock('./v1Client', () => ({
  v1FetchForWallet: (...args: unknown[]) => v1FetchForWallet(...args),
}))

vi.mock('../network/config', () => ({
  getActiveNetwork: () => getActiveNetwork(),
}))

import { createMoonPayWidgetUrl } from './deposit'

const WIDGET = {
  widget_url: 'https://buy.moonpay.com/?apiKey=pk_test_x&walletAddress=GPOOL&signature=abc',
  intent_id: 'i1',
  memo_id: '12345',
  pool_address: 'GPOOL',
  expires_at: '2026-12-15T12:00:00Z',
}

function sentBody(): Record<string, unknown> {
  const init = v1FetchForWallet.mock.calls[0]?.[2] as RequestInit
  return JSON.parse(String(init.body)) as Record<string, unknown>
}

describe('createMoonPayWidgetUrl', () => {
  beforeEach(() => {
    v1FetchForWallet.mockReset()
    v1FetchForWallet.mockResolvedValue(WIDGET)
    getActiveNetwork.mockResolvedValue('testnet')
  })

  it('POSTs the smart account and active network to the widget-url route', async () => {
    await expect(createMoonPayWidgetUrl('CWALLET', 'CABC123')).resolves.toEqual(WIDGET)

    expect(v1FetchForWallet).toHaveBeenCalledWith(
      'CWALLET',
      '/v1/on-ramp/moonpay/widget-url',
      expect.objectContaining({ method: 'POST' })
    )
    expect(sentBody()).toEqual({ smart_account_address: 'CABC123', network: 'testnet' })
  })

  it('sends the active network, not a hard-coded one', async () => {
    getActiveNetwork.mockResolvedValue('mainnet')
    await createMoonPayWidgetUrl('CWALLET', 'CABC123')
    expect(sentBody().network).toBe('mainnet')
  })

  it('sends fiat_amount with an upper-case fiat_code', async () => {
    await createMoonPayWidgetUrl('CWALLET', 'CABC123', { fiatAmount: '50', fiatCode: 'usd' })
    expect(sentBody()).toMatchObject({ fiat_amount: '50', fiat_code: 'USD' })
  })

  it('refuses fiat_amount without a 3-letter fiat_code before any request', async () => {
    await expect(
      createMoonPayWidgetUrl('CWALLET', 'CABC123', { fiatAmount: '50' })
    ).rejects.toThrow(/fiatCode/)
    await expect(
      createMoonPayWidgetUrl('CWALLET', 'CABC123', { fiatAmount: '50', fiatCode: 'US' })
    ).rejects.toThrow(/fiatCode/)
    expect(v1FetchForWallet).not.toHaveBeenCalled()
  })

  it('propagates API errors', async () => {
    v1FetchForWallet.mockRejectedValue(
      new Error('smart_account_address is not registered to the caller')
    )
    await expect(createMoonPayWidgetUrl('CWALLET', 'CABC123')).rejects.toThrow(/not registered/)
  })
})
