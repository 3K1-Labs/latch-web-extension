// @vitest-environment jsdom
import React from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { SwapQuoteVm, SwapTokenVm } from '../swap/swapVm'

const sendToBackground = vi.fn()
vi.mock('../lib/backgroundClient', () => ({
  sendToBackground: (...args: unknown[]) => sendToBackground(...args),
  cancelBackgroundRequest: vi.fn(),
  friendlyError: (e: { message?: string } | undefined) => e?.message ?? 'error',
}))

import { SwapScreen } from './SwapScreen'

const USDC: SwapTokenVm = {
  id: 'usdc',
  symbol: 'USDC',
  name: 'USD Coin',
  assetId: 'USDC:G1',
  contractId: 'CUSDC',
  decimals: 7,
  balance: '250.34',
}
const XLM: SwapTokenVm = {
  id: 'xlm',
  symbol: 'XLM',
  name: 'Stellar',
  assetId: 'native',
  contractId: 'CXLM',
  decimals: 7,
  balance: '20',
}

const CATALOG = [USDC, XLM]
const noop = () => {}
const PREFERRED = ['xlm']
const PRICES = { USDC: 1, XLM: 0.5 }

function Harness(props: {
  onConfirm: () => void
  onRunSetup: () => void
  setupRequired?: boolean
}) {
  const [quote, setQuote] = React.useState<SwapQuoteVm | null>(null)
  return (
    <SwapScreen
      surface="popup"
      accountId="acc"
      accountAddress="CA6A4AQYNF7SOWQ3GLR2BGMZEHXAVIRZA4KVWLTJJFC7MGXUA7495670D"
      payTokenCatalog={CATALOG}
      receiveTokenCatalog={CATALOG}
      preferredReceiveTokenIds={PREFERRED}
      tokenPriceUsdBySymbol={PRICES}
      onBack={noop}
      quote={quote}
      onQuoteChange={React.useCallback((q: SwapQuoteVm | null) => setQuote(q), [])}
      setupRequired={props.setupRequired}
      onConfirm={props.onConfirm}
      onRunSetup={props.onRunSetup}
    />
  )
}

function renderSwap(opts: { setupRequired?: boolean } = {}) {
  const onConfirm = vi.fn()
  const onRunSetup = vi.fn()
  render(
    <Harness onConfirm={onConfirm} onRunSetup={onRunSetup} setupRequired={opts.setupRequired} />
  )
  return { onConfirm, onRunSetup }
}

const QUOTE_RESPONSE = {
  ok: true,
  data: {
    quote: {
      providerName: 'Soroswap',
      amountInRaw: '100000000',
      amountOutRaw: '195000000',
      amountOutMinRaw: '194000000',
      slippageBps: 50,
      assetIn: { symbol: 'USDC', decimals: 7 },
      assetOut: { symbol: 'XLM', decimals: 7 },
    },
  },
}

async function enterAmountAndQuote(amount: string) {
  sendToBackground.mockResolvedValue(QUOTE_RESPONSE)
  fireEvent.change(screen.getByLabelText('Amount to pay'), { target: { value: amount } })
  await act(async () => {
    await vi.advanceTimersByTimeAsync(500)
  })
}

beforeEach(() => {
  vi.useFakeTimers()
  sendToBackground.mockReset()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('SwapScreen', () => {
  it('shows You Pay / You Receive with real balances', () => {
    renderSwap()
    expect(screen.getByText('Swap Tokens')).toBeTruthy()
    expect(screen.getByText('You Pay')).toBeTruthy()
    expect(screen.getByText('You Receive')).toBeTruthy()
    expect(screen.getByText('Balance: 250.34 USDC')).toBeTruthy()
    expect(screen.getByText('Balance: 20.00 XLM')).toBeTruthy()
  })

  it('switches tokens with the switch button', () => {
    renderSwap()
    fireEvent.click(screen.getByLabelText('Switch tokens'))
    expect(screen.getByLabelText('You pay: XLM')).toBeTruthy()
    expect(screen.getByLabelText('You receive: USDC')).toBeTruthy()
  })

  it('picks a token from the dropdown, swapping sides when it is the other token', () => {
    renderSwap()
    fireEvent.click(screen.getByLabelText('You receive: XLM'))
    const options = screen.getAllByRole('option')
    expect(options).toHaveLength(2)
    expect(options[0].textContent).toMatch(/USDC$/)
    expect(options[1].textContent).toMatch(/XLM$/)
    fireEvent.click(options[0].querySelector('button')!)
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(screen.getByLabelText('You pay: XLM')).toBeTruthy()
    expect(screen.getByLabelText('You receive: USDC')).toBeTruthy()
  })

  it('quotes the entered amount, shows the summary, and confirms from this screen', async () => {
    const { onConfirm, onRunSetup } = renderSwap()
    expect(screen.queryByText('Confirm Swap')).toBeNull()
    await enterAmountAndQuote('10')
    expect(screen.getByText('$10')).toBeTruthy()
    expect(sendToBackground).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'GET_SWAP_QUOTE',
        payload: expect.objectContaining({ assetInId: 'usdc', assetOutId: 'xlm', amountIn: '10' }),
      })
    )
    expect(screen.getByText('Summary')).toBeTruthy()
    expect(screen.getByText('Soroswap')).toBeTruthy()
    expect(screen.getAllByText('CA6A4A...95670D')).toHaveLength(2)
    expect(screen.getByText('19.5')).toBeTruthy()
    fireEvent.click(screen.getByText('Confirm Swap'))
    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onRunSetup).not.toHaveBeenCalled()
  })

  it('runs the one-time setup from the Confirm click when the build needs it', async () => {
    const { onConfirm, onRunSetup } = renderSwap({ setupRequired: true })
    await enterAmountAndQuote('10')
    fireEvent.click(screen.getByText('Confirm Swap'))
    expect(onRunSetup).toHaveBeenCalledTimes(1)
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('blocks Confirm when the amount is above the balance', async () => {
    renderSwap()
    await enterAmountAndQuote('9999')
    expect(screen.getByText('Insufficient balance')).toBeTruthy()
    expect((screen.getByText('Confirm Swap') as HTMLButtonElement).disabled).toBe(true)
  })

  it('enters the pay amount in USD and converts with the token price', () => {
    renderSwap()
    fireEvent.click(screen.getByLabelText('Switch tokens'))
    fireEvent.click(screen.getByLabelText('Enter amount in USD'))
    fireEvent.change(screen.getByLabelText('Amount to pay in USD'), { target: { value: '5' } })
    expect(screen.getByText('10 XLM')).toBeTruthy()
  })

  it('fills the max balance from the balance line', () => {
    renderSwap()
    fireEvent.click(screen.getByLabelText('Balance 250.34 USDC, use max'))
    expect((screen.getByLabelText('Amount to pay') as HTMLInputElement).value).toBe('250.34')
  })
})
