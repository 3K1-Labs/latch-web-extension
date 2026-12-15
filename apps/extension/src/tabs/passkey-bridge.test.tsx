// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'

import { createChromeMock } from '../test/chromeMock'
import { passkeyBridgeStorageKey } from '../ui/webauthn/passkeyBridge'
import PasskeyBridgeTab from './passkey-bridge'

describe('passkey-bridge window', () => {
  beforeEach(() => {
    globalThis.chrome = createChromeMock() as unknown as typeof chrome
  })

  it('names the wallet the passkey prompt is for', async () => {
    await chrome.storage.session.set({
      [passkeyBridgeStorageKey('t1')]: {
        mode: 'authentication',
        optionsJSON: { challenge: 'abc', allowCredentials: [{ id: 'cred-1' }] },
        accountLabel: 'Savings',
        createdAt: 1,
      },
    })
    window.location.hash = '#t1'
    render(<PasskeyBridgeTab />)

    expect(await screen.findByText('Unlock with Passkey')).toBeTruthy()
    expect(await screen.findByText("Confirm it's you to continue with Savings")).toBeTruthy()
    expect(screen.getByText('Savings')).toBeTruthy()
    const button = screen.getByRole('button', { name: 'Continue' }) as HTMLButtonElement
    expect(button.disabled).toBe(false)
    expect(screen.queryByLabelText('Back')).toBeNull()
  })

  it('offers Close when the session expired', async () => {
    window.location.hash = '#missing'
    render(<PasskeyBridgeTab />)
    expect(await screen.findByText(/session expired/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy()
  })
})
