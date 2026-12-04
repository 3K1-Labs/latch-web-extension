// @vitest-environment jsdom
import React from 'react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { send, ceremony } = vi.hoisted(() => ({ send: vi.fn(), ceremony: vi.fn() }))

vi.mock('../../../lib/backgroundClient', () => ({
  sendToBackground: send,
  friendlyError: (e: { message?: string } | undefined) => e?.message ?? 'error',
  logLatchError: vi.fn(),
}))
vi.mock('../../../webauthn/runWebauthnCredential', () => ({ runWebauthnCredential: ceremony }))
vi.mock('../../../webauthn/passkey', () => ({
  assertBeginOptionsRpIdMatchesCanonicalDomain: vi.fn(),
  assertRegistrationCeremonyForFinish: vi.fn(),
  enrichWebauthnRpIdHashErrorMessage: async (m: string) => m,
  prepareDiscoverableAuthenticationOptions: (o: unknown) => o,
  prepareRegistrationOptionsForCreate: (o: unknown) => o,
}))
vi.mock('../../../webauthn/passkeyName', () => ({
  reservePasskeyName: async () => ({ displayName: 'Savings', seq: 1, commit: async () => {} }),
}))

import { AddAccountFlow } from './AddAccountFlow'

type Reply = { ok: boolean; data?: unknown; error?: { message: string } }
const ACCOUNT = { id: 'new', mode: 'passkey', smartAccountAddress: 'C1' }
let replies: Record<string, (() => Reply) | undefined>

const button = (name: string) => screen.getByRole('button', { name })
const calls = (type: string) => send.mock.calls.filter(([m]) => m.type === type)

function renderFlow() {
  const props = {
    surface: 'popup' as const,
    onBack: vi.fn(),
    onComplete: vi.fn(),
    onGoHome: vi.fn(),
    onAccountsChanged: vi.fn(),
  }
  render(<AddAccountFlow {...props} />)
  return props
}

function choose(method: RegExp) {
  fireEvent.click(screen.getByRole('radio', { name: method }))
  fireEvent.click(button('Continue'))
}

function nameAndCreate() {
  fireEvent.change(screen.getByLabelText('Account Name'), { target: { value: 'Savings' } })
  fireEvent.click(button('Create Smart Account'))
}

async function createPasskey() {
  await waitFor(() => expect((button('Create Passkey') as HTMLButtonElement).disabled).toBe(false))
  fireEvent.click(button('Create Passkey'))
}

beforeEach(() => {
  replies = {}
  ceremony.mockReset().mockResolvedValue({})
  send
    .mockReset()
    .mockImplementation(async (m: { type: string }) =>
      (replies[m.type] ?? (() => ({ ok: true, data: { options: {}, accounts: [] } })))()
    )
})
afterEach(cleanup)

describe('AddAccountFlow results', () => {
  it('shows success with the deployment link and leaves for Home', async () => {
    replies.PASSKEY_REG_FINISH = () => ({ ok: true, data: { account: ACCOUNT, txHash: 'abc' } })
    replies.GET_ACTIVE_NETWORK = () => ({ ok: true, data: { network: 'testnet' } })
    const props = renderFlow()
    choose(/Create passkey/)
    nameAndCreate()
    await createPasskey()

    expect(await screen.findByText('Account Created!')).toBeTruthy()
    expect(screen.getByText(/^Savings has been successfully set up/)).toBeTruthy()
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    fireEvent.click(button('View Transaction'))
    expect(open.mock.calls[0]![0]).toBe('https://stellar.expert/explorer/testnet/tx/abc')
    fireEvent.click(button('Back to Home'))
    expect(props.onGoHome).toHaveBeenCalled()
  })

  it('hides View Transaction without a hash', async () => {
    replies.PASSKEY_REG_FINISH = () => ({ ok: true, data: { account: ACCOUNT } })
    renderFlow()
    choose(/Create passkey/)
    nameAndCreate()
    await createPasskey()
    await screen.findByText('Account Created!')
    expect(screen.queryByRole('button', { name: 'View Transaction' })).toBeNull()
  })

  it('still succeeds when naming the created account fails', async () => {
    replies.PASSKEY_REG_FINISH = () => ({ ok: true, data: { account: ACCOUNT } })
    replies.RENAME_ACCOUNT = () => {
      throw new Error('timeout')
    }
    renderFlow()
    choose(/Create passkey/)
    nameAndCreate()
    await createPasskey()
    expect(await screen.findByText('Account Created!')).toBeTruthy()
  })

  it('shows failure when creation fails, and Try Again repeats the ceremony', async () => {
    replies.PASSKEY_REG_FINISH = () => ({ ok: false, error: { message: 'deploy failed' } })
    renderFlow()
    choose(/Create passkey/)
    nameAndCreate()
    await createPasskey()
    expect(await screen.findByText('Account not created!')).toBeTruthy()
    expect(screen.getByText('deploy failed')).toBeTruthy()

    replies.PASSKEY_REG_FINISH = () => ({ ok: true, data: { account: ACCOUNT } })
    fireEvent.click(button('Try Again'))
    await createPasskey()
    expect(await screen.findByText('Account Created!')).toBeTruthy()
    expect(ceremony).toHaveBeenCalledTimes(2)
  })

  it('keeps a cancelled ceremony inline', async () => {
    ceremony.mockRejectedValue(new Error('cancelled'))
    renderFlow()
    choose(/Create passkey/)
    nameAndCreate()
    await createPasskey()
    await waitFor(() => expect(ceremony).toHaveBeenCalled())
    await waitFor(() =>
      expect((button('Create Passkey') as HTMLButtonElement).disabled).toBe(false)
    )
    expect(screen.getByText('cancelled')).toBeTruthy()
    expect(screen.queryByText('Account not created!')).toBeNull()
  })

  it('existing passkey: Try Again asks for the passkey again and keeps the name', async () => {
    replies.PASSKEY_AUTH_FINISH = () => ({ ok: false, error: { message: 'nope' } })
    renderFlow()
    choose(/Existing passkey/)
    const authenticate = async () => {
      await waitFor(() =>
        expect((button('Authenticate') as HTMLButtonElement).disabled).toBe(false)
      )
      fireEvent.click(button('Authenticate'))
      await screen.findByLabelText('Account Name')
    }
    await authenticate()
    nameAndCreate()
    await screen.findByText('Account not created!')
    expect(calls('PASSKEY_AUTH_FINISH')).toHaveLength(1)
    fireEvent.click(button('Try Again'))
    await authenticate()
    expect((screen.getByLabelText('Account Name') as HTMLInputElement).value).toBe('Savings')
  })

  it('existing passkey: a cancelled prompt stays inline and Authenticate can be retried', async () => {
    ceremony.mockRejectedValueOnce(new Error('cancelled'))
    renderFlow()
    choose(/Existing passkey/)
    const ready = () =>
      waitFor(() => expect((button('Authenticate') as HTMLButtonElement).disabled).toBe(false))
    await ready()
    expect(screen.getByText('Passkey Found')).toBeTruthy()
    fireEvent.click(button('Authenticate'))
    await waitFor(() => expect(ceremony).toHaveBeenCalledTimes(1))
    await ready()
    expect(screen.getByText('cancelled')).toBeTruthy()
    fireEvent.click(button('Authenticate'))
    expect(await screen.findByLabelText('Account Name')).toBeTruthy()
  })

  it('existing passkey: Back does nothing while the prompt is open', async () => {
    ceremony.mockReturnValue(new Promise(() => {}))
    renderFlow()
    choose(/Existing passkey/)
    await waitFor(() => expect((button('Authenticate') as HTMLButtonElement).disabled).toBe(false))
    fireEvent.click(button('Authenticate'))
    await screen.findByText('Authenticating…')
    fireEvent.click(button('Back'))
    expect(screen.getByText('Use Existing Passkey')).toBeTruthy()
  })

  it('create passkey: Back does nothing while the prompt is open', async () => {
    ceremony.mockReturnValue(new Promise(() => {}))
    renderFlow()
    choose(/Create passkey/)
    nameAndCreate()
    await createPasskey()
    await screen.findByText('Creating passkey…')
    expect(screen.getByText('Biometric Security')).toBeTruthy()
    fireEvent.click(button('Back'))
    expect(screen.getByText('Register a New Passkey for this wallet')).toBeTruthy()
  })
})
