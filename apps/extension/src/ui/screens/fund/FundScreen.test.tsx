// @vitest-environment jsdom
import React from 'react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const startMoonPayOnRamp = vi.fn()
vi.mock('../../fund/startMoonPayOnRamp', () => ({
  startMoonPayOnRamp: (...args: unknown[]) => startMoonPayOnRamp(...args),
}))

import { FundScreen } from './FundScreen'

function renderFund(overrides: Partial<React.ComponentProps<typeof FundScreen>> = {}) {
  const props: React.ComponentProps<typeof FundScreen> = {
    accountId: 'acc-1',
    accountMode: 'passkey',
    passkeyCredentialId: 'cred-1',
    surface: 'popup',
    onBack: vi.fn(),
    onOpenReceive: vi.fn(),
    ...overrides,
  }
  render(<FundScreen {...props} />)
  return props
}

beforeEach(() => {
  startMoonPayOnRamp.mockReset()
  startMoonPayOnRamp.mockResolvedValue({})
})
afterEach(cleanup)

describe('FundScreen', () => {
  it('offers only MoonPay and receive from another wallet', () => {
    renderFund()
    expect(screen.getByText('Add Funds')).toBeTruthy()
    expect(screen.getByText('MoonPay')).toBeTruthy()
    expect(screen.getByText('Receive from another Wallet')).toBeTruthy()
    expect(screen.queryByText(/Transak|Fonbnk/)).toBeNull()
  })

  it('starts the MoonPay on-ramp for the active account', async () => {
    renderFund()
    fireEvent.click(screen.getByRole('button', { name: /MoonPay/ }))
    await waitFor(() =>
      expect(startMoonPayOnRamp).toHaveBeenCalledWith({
        accountId: 'acc-1',
        passkeyCredentialId: 'cred-1',
        surface: 'popup',
      })
    )
  })

  it('shows the on-ramp error', async () => {
    startMoonPayOnRamp.mockRejectedValue(new Error('MoonPay is down'))
    renderFund()
    fireEvent.click(screen.getByRole('button', { name: /MoonPay/ }))
    expect((await screen.findByRole('alert')).textContent).toBe('MoonPay is down')
  })

  it('disables MoonPay for multisig wallets', () => {
    renderFund({ accountMode: 'multisig' })
    const moonPay = screen.getByRole('button', { name: /MoonPay/ }) as HTMLButtonElement
    expect(moonPay.disabled).toBe(true)
    expect(screen.getByText('Not available for multisig wallets yet')).toBeTruthy()
  })

  it('opens receive', () => {
    const props = renderFund()
    fireEvent.click(screen.getByRole('button', { name: /Receive from another Wallet/ }))
    expect(props.onOpenReceive).toHaveBeenCalled()
  })
})
