import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { RuleOp, StoredAccount } from '@latch/types'

const buildAllowance = vi.fn()
const buildSession = vi.fn()
const buildRevokeRule = vi.fn()
const buildExtendRule = vi.fn()
const buildAllowanceLimit = vi.fn()
const confirmRuleChange = vi.fn()
const signAndSubmit = vi.fn()

vi.mock('../backend', async () => {
  const { BackendError } = await import('../api/client')
  return {
    BackendError,
    buildAllowance: (...a: unknown[]) => buildAllowance(...a),
    buildSession: (...a: unknown[]) => buildSession(...a),
    buildRevokeRule: (...a: unknown[]) => buildRevokeRule(...a),
    buildExtendRule: (...a: unknown[]) => buildExtendRule(...a),
    buildAllowanceLimit: (...a: unknown[]) => buildAllowanceLimit(...a),
    confirmRuleChange: (...a: unknown[]) => confirmRuleChange(...a),
  }
})
vi.mock('../tx/signBuiltTx', () => ({
  signAndSubmitBuiltTxInBackground: (...a: unknown[]) => signAndSubmit(...a),
}))
vi.mock('../signers/confirmRetry', async (importActual) => {
  const actual = await importActual<typeof import('../signers/confirmRetry')>()
  return {
    confirmWithSettlementRetry: <T>(run: () => Promise<T>, opts?: object) =>
      actual.confirmWithSettlementRetry(run, { ...opts, delayMs: 0 }),
  }
})

import { BackendError } from '../api/client'
import { createChromeMock } from '../../test/chromeMock'
import { getPendingRuleConfirm } from '../storage'
import {
  __resetRuleChangeStateForTests,
  executeRuleChange,
  resumeRuleConfirm,
} from './executeRuleChange'

const SPENDER = '3f'.repeat(32)

const PASSKEY_ACCOUNT = {
  id: 'p',
  mode: 'passkey',
  smartAccountAddress: 'CPASSKEY',
  passkeyKeyDataHex: 'ab12',
  passkeyCredentialId: 'cred-a',
} as unknown as StoredAccount

const SEED_ACCOUNT = {
  id: 's',
  mode: 'mnemonic',
  smartAccountAddress: 'CSEED',
  gAddress: 'GSEED',
} as unknown as StoredAccount

const CREATE: RuleOp = {
  kind: 'allowance_create',
  assetId: 'usdc',
  spenderPublicKey: SPENDER,
  limit: '10',
  period: 'day',
  durationSeconds: 86400,
}

const TX_BUILD = { txXdr: 'AAA', ruleValidUntil: 10, ruleId: 0, contextRuleId: 0 }

describe('executeRuleChange', () => {
  beforeEach(async () => {
    globalThis.chrome = createChromeMock() as unknown as typeof chrome
    __resetRuleChangeStateForTests()
    for (const m of [
      buildAllowance,
      buildSession,
      buildRevokeRule,
      buildExtendRule,
      buildAllowanceLimit,
      confirmRuleChange,
      signAndSubmit,
    ])
      m.mockReset()
    buildAllowance.mockResolvedValue(TX_BUILD)
    buildRevokeRule.mockResolvedValue(TX_BUILD)
    signAndSubmit.mockResolvedValue({ transactionHash: 'hash-1' })
    confirmRuleChange.mockResolvedValue({
      confirmed: true,
      function: 'add_context_rule',
      ruleId: 42,
    })
  })

  it('builds, signs, confirms, and returns the ruleId from confirm (passkey)', async () => {
    const res = await executeRuleChange(CREATE, { activeAccount: PASSKEY_ACCOUNT })

    expect(buildAllowance).toHaveBeenCalledWith({
      signerType: 'passkey',
      keyDataHex: 'ab12',
      callerCredentialId: 'cred-a',
      smartAccountAddress: 'CPASSKEY',
      assetId: 'usdc',
      spenderPublicKeyHex: SPENDER,
      limit: '10',
      period: 'day',
      durationSeconds: 86400,
    })
    expect(signAndSubmit).toHaveBeenCalledWith({ build: TX_BUILD, activeAccount: PASSKEY_ACCOUNT })
    expect(confirmRuleChange).toHaveBeenCalledWith({
      smartAccountAddress: 'CPASSKEY',
      txHash: 'hash-1',
      callerCredentialId: 'cred-a',
    })
    expect(res).toEqual({
      ruleId: 42,
      function: 'add_context_rule',
      txHash: 'hash-1',
      validUntilLedger: 10,
    })
    expect(await getPendingRuleConfirm('CPASSKEY')).toBeUndefined()
  })

  it('uses the delegated signer and no callerCredentialId for seed wallets', async () => {
    await executeRuleChange(
      { kind: 'revoke', ruleKind: 'allowance', ruleId: 5 },
      { activeAccount: SEED_ACCOUNT }
    )
    expect(buildRevokeRule).toHaveBeenCalledWith('allowance', 5, {
      signerType: 'delegated',
      gAddress: 'GSEED',
      smartAccountAddress: 'CSEED',
    })
    expect(confirmRuleChange).toHaveBeenCalledWith({
      smartAccountAddress: 'CSEED',
      txHash: 'hash-1',
      callerCredentialId: undefined,
    })
  })

  it('returns alreadyConfigured without signing', async () => {
    buildAllowance.mockResolvedValue({
      alreadyConfigured: true,
      ruleId: 3,
      ruleValidUntil: 9,
      expiryDiffers: false,
    })
    const res = await executeRuleChange(CREATE, { activeAccount: PASSKEY_ACCOUNT })
    expect(res).toEqual({
      ruleId: 3,
      alreadyConfigured: true,
      expiryDiffers: false,
      validUntilLedger: 9,
    })
    expect(signAndSubmit).not.toHaveBeenCalled()
  })

  it('passes expiryDiffers through so the UI can offer extend', async () => {
    buildAllowance.mockResolvedValue({
      alreadyConfigured: true,
      ruleId: 3,
      ruleValidUntil: 9,
      expiryDiffers: true,
    })
    const res = await executeRuleChange(CREATE, { activeAccount: PASSKEY_ACCOUNT })
    expect(res.expiryDiffers).toBe(true)
  })

  it('persists nothing when signing fails, and re-signs the cached build on retry', async () => {
    signAndSubmit.mockRejectedValueOnce(new Error('passkey cancelled'))
    await expect(executeRuleChange(CREATE, { activeAccount: PASSKEY_ACCOUNT })).rejects.toThrow(
      'passkey cancelled'
    )
    expect(await getPendingRuleConfirm('CPASSKEY')).toBeUndefined()
    expect(confirmRuleChange).not.toHaveBeenCalled()

    // Retry within the window: no second build (the server would answer rule_change_pending).
    await executeRuleChange(CREATE, { activeAccount: PASSKEY_ACCOUNT })
    expect(buildAllowance).toHaveBeenCalledTimes(1)
    expect(signAndSubmit).toHaveBeenCalledTimes(2)
  })

  it('builds again once the cached build is too old', async () => {
    let t = 1_000
    signAndSubmit.mockRejectedValueOnce(new Error('passkey cancelled'))
    await expect(
      executeRuleChange(CREATE, { activeAccount: PASSKEY_ACCOUNT, now: () => t })
    ).rejects.toThrow()
    t += 5 * 60 * 1000
    await executeRuleChange(CREATE, { activeAccount: PASSKEY_ACCOUNT, now: () => t })
    expect(buildAllowance).toHaveBeenCalledTimes(2)
  })

  it('without a cached build, rule_change_pending is surfaced once, not looped', async () => {
    buildAllowance.mockRejectedValue(
      new BackendError('pending', { status: 409, code: 'rule_change_pending' })
    )
    await expect(
      executeRuleChange(CREATE, { activeAccount: PASSKEY_ACCOUNT })
    ).rejects.toMatchObject({
      code: 'rule_change_pending',
      message: expect.stringMatching(/few minutes/),
    })
    expect(buildAllowance).toHaveBeenCalledTimes(1)
  })

  it('a submit failure persists nothing', async () => {
    signAndSubmit.mockRejectedValue(
      new BackendError('boom', { status: 500, code: 'internal_error' })
    )
    await expect(
      executeRuleChange(CREATE, { activeAccount: PASSKEY_ACCOUNT })
    ).rejects.toMatchObject({
      code: 'internal_error',
    })
    expect(await getPendingRuleConfirm('CPASSKEY')).toBeUndefined()
  })

  it('rules_changed on submit drops the cached build so the next try rebuilds', async () => {
    signAndSubmit.mockRejectedValueOnce(
      new BackendError('changed', { status: 409, code: 'rules_changed' })
    )
    await expect(
      executeRuleChange(CREATE, { activeAccount: PASSKEY_ACCOUNT })
    ).rejects.toMatchObject({
      code: 'rules_changed',
    })
    await executeRuleChange(CREATE, { activeAccount: PASSKEY_ACCOUNT })
    expect(buildAllowance).toHaveBeenCalledTimes(2)
  })

  it('retries confirm while the tx is settling, then succeeds', async () => {
    confirmRuleChange
      .mockRejectedValueOnce(
        new BackendError('settling', { status: 400, code: 'validation_error' })
      )
      .mockResolvedValueOnce({ confirmed: true, function: 'add_context_rule', ruleId: 8 })
    const res = await executeRuleChange(CREATE, { activeAccount: PASSKEY_ACCOUNT })
    expect(res.ruleId).toBe(8)
    expect(confirmRuleChange).toHaveBeenCalledTimes(2)
  })

  it('keeps the pending record when confirm keeps failing with rule_index_failed, then resumes', async () => {
    confirmRuleChange.mockRejectedValue(
      new BackendError('index', { status: 500, code: 'rule_index_failed' })
    )
    await expect(
      executeRuleChange(CREATE, { activeAccount: PASSKEY_ACCOUNT })
    ).rejects.toMatchObject({
      code: 'rule_index_failed',
    })
    expect(confirmRuleChange).toHaveBeenCalledTimes(5)
    expect(await getPendingRuleConfirm('CPASSKEY')).toMatchObject({ txHash: 'hash-1', op: CREATE })

    confirmRuleChange
      .mockReset()
      .mockResolvedValue({ confirmed: true, function: 'add_context_rule', ruleId: 9 })
    const resumed = await resumeRuleConfirm(PASSKEY_ACCOUNT)
    expect(resumed).toEqual({
      resumed: true,
      op: CREATE,
      result: { ruleId: 9, function: 'add_context_rule', txHash: 'hash-1' },
    })
    expect(signAndSubmit).toHaveBeenCalledTimes(1)
    expect(await getPendingRuleConfirm('CPASSKEY')).toBeUndefined()
  })

  it('resume with nothing pending is a no-op', async () => {
    expect(await resumeRuleConfirm(PASSKEY_ACCOUNT)).toEqual({ resumed: false })
  })

  it('refuses a second change on the same wallet while one is running', async () => {
    let release!: () => void
    signAndSubmit.mockImplementationOnce(
      () => new Promise((resolve) => (release = () => resolve({ transactionHash: 'h' })))
    )
    const first = executeRuleChange(CREATE, { activeAccount: PASSKEY_ACCOUNT })
    await vi.waitFor(() => expect(signAndSubmit).toHaveBeenCalled())
    await expect(
      executeRuleChange(
        { kind: 'revoke', ruleKind: 'allowance', ruleId: 1 },
        { activeAccount: PASSKEY_ACCOUNT }
      )
    ).rejects.toMatchObject({ code: 'rule_change_in_progress' })
    release()
    await first
  })

  it('refuses multisig accounts before any request', async () => {
    await expect(
      executeRuleChange(CREATE, {
        activeAccount: { ...PASSKEY_ACCOUNT, mode: 'multisig' } as StoredAccount,
      })
    ).rejects.toMatchObject({ code: 'admin_signer_unavailable' })
    expect(buildAllowance).not.toHaveBeenCalled()
  })

  it('rejects an invalid spender key before building', async () => {
    await expect(
      executeRuleChange({ ...CREATE, spenderPublicKey: 'nope' } as RuleOp, {
        activeAccount: PASSKEY_ACCOUNT,
      })
    ).rejects.toMatchObject({ code: 'validation_error' })
    expect(buildAllowance).not.toHaveBeenCalled()
  })

  it('sends extend and limit ops to the right builds', async () => {
    buildExtendRule.mockResolvedValue(TX_BUILD)
    buildAllowanceLimit.mockResolvedValue(TX_BUILD)
    await executeRuleChange(
      { kind: 'extend', ruleKind: 'session', ruleId: 2, durationSeconds: 600 },
      { activeAccount: PASSKEY_ACCOUNT }
    )
    expect(buildExtendRule).toHaveBeenCalledWith(
      'session',
      2,
      expect.objectContaining({ durationSeconds: 600 })
    )
    await executeRuleChange(
      { kind: 'allowance_limit', ruleId: 2, limit: '20' },
      { activeAccount: PASSKEY_ACCOUNT }
    )
    expect(buildAllowanceLimit).toHaveBeenCalledWith(2, expect.objectContaining({ limit: '20' }))
  })
})
