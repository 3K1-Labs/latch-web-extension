import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createChromeMock } from '../../test/chromeMock'
import {
  passkeyBridgeResultStorageKey,
  passkeyBridgeStorageKey,
  runPasskeyBridgeAndWait,
  UNPINNED_PASSKEY_MESSAGE,
} from '../webauthn/passkeyBridge'

describe('background passkeyBridge', () => {
  beforeEach(() => {
    const mock = createChromeMock()
    globalThis.chrome = mock as unknown as typeof chrome
    vi.spyOn(crypto, 'randomUUID').mockReturnValue(
      '00000000-0000-4000-8000-000000000001' as `${string}-${string}-${string}-${string}-${string}`
    )
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('resolves when result is published via storage', async () => {
    const ticket = '00000000-0000-4000-8000-000000000001'
    const waiter = runPasskeyBridgeAndWait({
      mode: 'authentication',
      optionsJSON: {
        challenge: 'abc',
        rpId: 'example.com',
        allowCredentials: [{ id: 'cred-1', type: 'public-key' }],
      },
      timeoutMs: 5_000,
    })

    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()

    await chrome.storage.session.set({
      [passkeyBridgeResultStorageKey(ticket)]: {
        ok: true,
        response: { id: 'cred' },
        createdAt: Date.now(),
      },
    })

    await expect(waiter).resolves.toEqual({ id: 'cred' })
  })

  it('rejects when published failure result arrives via storage', async () => {
    const ticket = '00000000-0000-4000-8000-000000000001'
    const waiter = runPasskeyBridgeAndWait({
      mode: 'registration',
      optionsJSON: { challenge: 'xyz' },
      timeoutMs: 5_000,
    })

    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()

    await chrome.storage.session.set({
      [passkeyBridgeResultStorageKey(ticket)]: {
        ok: false,
        error: 'User cancelled.',
        createdAt: Date.now(),
      },
    })

    await expect(waiter).rejects.toThrow('User cancelled.')
  })

  it('closes the bridge window once the ceremony settles', async () => {
    const ticket = '00000000-0000-4000-8000-000000000001'
    const removeSpy = vi.spyOn(chrome.windows, 'remove')
    const waiter = runPasskeyBridgeAndWait({
      mode: 'authentication',
      optionsJSON: { challenge: 'abc', allowCredentials: [{ id: 'cred-1', type: 'public-key' }] },
      timeoutMs: 5_000,
    })

    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()

    await chrome.storage.session.set({
      [passkeyBridgeResultStorageKey(ticket)]: {
        ok: true,
        response: { id: 'cred' },
        createdAt: Date.now(),
      },
    })

    await expect(waiter).resolves.toEqual({ id: 'cred' })
    expect(removeSpy).toHaveBeenCalledWith(99)
  })

  it('refuses an authentication prompt that does not name a passkey', async () => {
    const createSpy = vi.spyOn(chrome.windows, 'create')
    await expect(
      runPasskeyBridgeAndWait({ mode: 'authentication', optionsJSON: { challenge: 'abc' } })
    ).rejects.toThrow(UNPINNED_PASSKEY_MESSAGE)
    await expect(
      runPasskeyBridgeAndWait({
        mode: 'authentication',
        optionsJSON: { challenge: 'abc', allowCredentials: [] },
      })
    ).rejects.toThrow(UNPINNED_PASSKEY_MESSAGE)
    expect(createSpy).not.toHaveBeenCalled()
  })

  it('allows an unpinned prompt only for discoverable login', async () => {
    const ticket = '00000000-0000-4000-8000-000000000001'
    const waiter = runPasskeyBridgeAndWait({
      mode: 'authentication',
      optionsJSON: { challenge: 'abc' },
      discoverable: true,
      timeoutMs: 5_000,
    })
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
    await chrome.storage.session.set({
      [passkeyBridgeResultStorageKey(ticket)]: { ok: true, response: { id: 'c' }, createdAt: 1 },
    })
    await expect(waiter).resolves.toEqual({ id: 'c' })
  })

  it('stores the wallet name for the bridge window', async () => {
    const ticket = '00000000-0000-4000-8000-000000000001'
    const setSpy = vi.spyOn(chrome.storage.session, 'set')
    const waiter = runPasskeyBridgeAndWait({
      mode: 'authentication',
      optionsJSON: { challenge: 'abc', allowCredentials: [{ id: 'cred-1' }] },
      accountLabel: ' Savings ',
      timeoutMs: 5_000,
    })
    await Promise.resolve()
    await Promise.resolve()
    const stored = setSpy.mock.calls
      .map((c) => (c[0] as Record<string, unknown>)[passkeyBridgeStorageKey(ticket)])
      .find(Boolean) as { accountLabel?: string } | undefined
    expect(stored?.accountLabel).toBe('Savings')
    await chrome.storage.session.set({
      [passkeyBridgeResultStorageKey(ticket)]: { ok: true, response: { id: 'c' }, createdAt: 1 },
    })
    await waiter
  })

  it('settles as cancelled when the bridge window is closed', async () => {
    let onRemoved: ((id: number) => void) | undefined
    vi.spyOn(chrome.windows.onRemoved, 'addListener').mockImplementation(((
      fn: (id: number) => void
    ) => {
      onRemoved = fn
    }) as never)
    const waiter = runPasskeyBridgeAndWait({
      mode: 'registration',
      optionsJSON: { challenge: 'abc' },
      timeoutMs: 5_000,
    })
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
    onRemoved?.(99)
    await expect(waiter).rejects.toThrow('Passkey was cancelled.')
  })
})
