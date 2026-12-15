import { describe, expect, it } from 'vitest'

import type { StoredAccount } from '@latch/types'

import { adminSignerFor, callerCredentialIdFor } from './adminSigner'

const acct = (patch: Partial<StoredAccount>) =>
  ({ id: 'a', smartAccountAddress: 'C1', ...patch }) as StoredAccount

describe('adminSignerFor', () => {
  it('returns the passkey block with callerCredentialId', () => {
    expect(
      adminSignerFor(acct({ mode: 'passkey', passkeyKeyDataHex: 'ab', passkeyCredentialId: 'cr' }))
    ).toEqual({ signerType: 'passkey', keyDataHex: 'ab', callerCredentialId: 'cr' })
  })

  it('returns the delegated block for seed wallets', () => {
    expect(adminSignerFor(acct({ mode: 'mnemonic', gAddress: 'GABC' }))).toEqual({
      signerType: 'delegated',
      gAddress: 'GABC',
    })
  })

  it('refuses multisig wallets', () => {
    expect(() => adminSignerFor(acct({ mode: 'multisig' }))).toThrow(/proposals/)
    expect(() =>
      adminSignerFor(
        acct({
          mode: 'passkey',
          passkeyKeyDataHex: 'ab',
          passkeyCredentialId: 'c',
          multisigThreshold: 2,
        })
      )
    ).toThrow(/proposals/)
  })

  it('refuses incomplete accounts with a typed error', () => {
    expect(() => adminSignerFor(acct({ mode: 'passkey', passkeyKeyDataHex: 'ab' }))).toThrow(
      expect.objectContaining({ code: 'admin_signer_unavailable' })
    )
    expect(() => adminSignerFor(acct({ mode: 'mnemonic' }))).toThrow(
      expect.objectContaining({ code: 'admin_signer_unavailable' })
    )
  })

  it('sends callerCredentialId only for passkey wallets', () => {
    expect(callerCredentialIdFor(acct({ mode: 'passkey', passkeyCredentialId: 'cr' }))).toBe('cr')
    expect(
      callerCredentialIdFor(acct({ mode: 'mnemonic', passkeyCredentialId: 'cr' }))
    ).toBeUndefined()
  })
})
