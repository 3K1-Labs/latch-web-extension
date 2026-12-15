import { describe, expect, it } from 'vitest'

import type { StoredAccount } from '@latch/types'

import { proposalSummaryFromRow } from '../lib/multisigProposal'
import {
  addSignerRequest,
  canRemoveSigner,
  delegatedMemberFromInput,
  localPasskeyCandidates,
  memberViews,
  removeSignerRequest,
  setThresholdRequest,
  signerChangeErrorMessage,
  thresholdOptions,
} from './signerChanges'

const G = 'GBRPYHIL2CI3FNQ4BXLFMNDLFJUNPU2HY3ZMFSHONUCEOASW7QC7OX2H'

describe('signer changes', () => {
  it('only allows removal when the rest can still meet the threshold', () => {
    expect(canRemoveSigner(2, 3)).toBe(true)
    expect(canRemoveSigner(3, 3)).toBe(false)
    expect(canRemoveSigner(1, 1)).toBe(false)
  })

  it('offers thresholds 1..N', () => {
    expect(thresholdOptions(3)).toEqual([1, 2, 3])
  })

  it('builds one-change proposal bodies', () => {
    expect(setThresholdRequest('CA', 3)).toEqual({
      smartAccountAddress: 'CA',
      operationKind: 'set_threshold',
      threshold: 3,
    })
    expect(removeSignerRequest('CA', 'm1')).toEqual({
      smartAccountAddress: 'CA',
      operationKind: 'remove_signer',
      memberId: 'm1',
    })
    expect(addSignerRequest('CA', { memberType: 'delegated', gAddress: G }).newMember).toEqual({
      memberType: 'delegated',
      gAddress: G,
    })
  })

  it('validates a pasted G-address and refuses duplicates', () => {
    expect(delegatedMemberFromInput('nope', '', []).ok).toBe(false)
    expect(delegatedMemberFromInput(G, '', [{ gAddress: G }]).ok).toBe(false)
    const ok = delegatedMemberFromInput(` ${G} `, ' Alex ', [])
    expect(ok).toEqual({
      ok: true,
      member: { memberType: 'delegated', gAddress: G, label: 'Alex' },
    })
  })

  it('lists local passkeys that are not already signers', () => {
    const accounts = [
      {
        id: 'a',
        mode: 'passkey',
        label: 'Main',
        passkeyKeyDataHex: 'AA',
        passkeyCredentialId: 'c1',
      },
      {
        id: 'b',
        mode: 'passkey',
        label: 'Taken',
        passkeyKeyDataHex: 'bb',
        passkeyCredentialId: 'c2',
      },
      { id: 'c', mode: 'mnemonic', label: 'Seed' },
    ] as unknown as StoredAccount[]
    const out = localPasskeyCandidates(accounts, [{ id: 'm', keyDataHex: '0xBB' }])
    expect(out).toEqual([{ accountId: 'a', label: 'Main', keyDataHex: 'aa', credentialId: 'c1' }])
  })

  it('marks the active member as You', () => {
    const v = memberViews(
      [
        { id: 'm1', memberType: 'webauthn' },
        { id: 'm2', memberType: 'delegated', gAddress: G, label: 'Bob' },
      ],
      'm1'
    )
    expect(v[0]).toMatchObject({ isYou: true, kind: 'passkey', label: 'Passkey 1' })
    expect(v[1]).toMatchObject({ isYou: false, kind: 'key', label: 'Bob', gAddress: G })
  })

  it('maps proposal errors', () => {
    expect(signerChangeErrorMessage({ code: 'policy_not_available' })).toMatch(/aren't available/)
    expect(
      signerChangeErrorMessage({
        code: 'validation_error',
        message:
          'invalid multisig signer or threshold change: removing a signer would leave 1 signers for a threshold of 2; lower the threshold first',
      })
    ).toBe(
      'Removing a signer would leave 1 signers for a threshold of 2; lower the threshold first'
    )
  })

  it('summarises rule-change proposals', () => {
    expect(
      proposalSummaryFromRow({ operationKind: 'set_threshold', operationParams: { threshold: 3 } })
    ).toBe('Change threshold to 3')
    expect(
      proposalSummaryFromRow({
        operationKind: 'add_signer',
        operationParams: { memberType: 'delegated', gAddress: G },
      })
    ).toBe('Add signer GBRP…OX2H')
    expect(
      proposalSummaryFromRow({
        operationKind: 'remove_signer',
        operationParams: { memberId: 'm2' },
        members: [{ id: 'm2', label: 'Bob' }],
      })
    ).toBe('Remove signer Bob')
  })
})
