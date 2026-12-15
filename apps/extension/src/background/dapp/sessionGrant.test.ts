import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { RequestSessionParams, StoredAccount } from '@latch/types'

const state = vi.hoisted(() => ({
  accounts: [] as StoredAccount[],
  activeAccountId: undefined as string | undefined,
  permissions: {} as Record<string, string[]>,
  grants: [] as Array<Record<string, unknown>>,
}))

vi.mock('../storage', () => ({
  getAccounts: async () => ({ accounts: state.accounts, activeAccountId: state.activeAccountId }),
  getDappPermissions: async (origin: string) => state.permissions[origin] ?? [],
  isDappOriginDisconnected: async () => false,
  getDappSessionGrants: async () => state.grants,
  upsertDappSessionGrant: async (g: Record<string, unknown>) => {
    state.grants = [
      ...state.grants.filter(
        (x) => !(x.smartAccountAddress === g.smartAccountAddress && x.ruleId === g.ruleId)
      ),
      g,
    ]
  },
  removeDappSessionGrant: async (addr: string, ruleId: number) => {
    state.grants = state.grants.filter(
      (x) => !(x.smartAccountAddress === addr && x.ruleId === ruleId)
    )
  },
  updateDappSessionGrantExpiry: async (addr: string, ruleId: number, expiresAt: number) => {
    state.grants = state.grants.map((x) =>
      x.smartAccountAddress === addr && x.ruleId === ruleId ? { ...x, expiresAt } : x
    )
  },
}))
vi.mock('../rules/executeRuleChange', () => ({ executeRuleChange: vi.fn() }))

import { resetDappApprovalSessionForTests, resolveDappRequestDecision } from './approvalSession'
import { getDappRequest } from './requestState'
import {
  approveDappSessionRequest,
  dappSessionsForOrigin,
  enqueueDappSessionRequest,
  noteSessionRuleChange,
  sessionGrantOrigins,
} from './sessionGrant'

const ORIGIN = 'https://app.example'
const WALLET = 'CCVQSVAAVAZRKSRPIM4532FDQLEU66QOIAGED776ERV2IJP24OGK3IOS'
const TARGET = 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC'
const REQUEST: RequestSessionParams = {
  targetContract: TARGET,
  sessionPublicKey: 'a'.repeat(64),
  allowedFns: ['play'],
  durationSeconds: 3600,
}

const passkeyAccount = {
  id: 'acc',
  mode: 'passkey',
  label: 'Main',
  smartAccountAddress: WALLET,
  passkeyKeyDataHex: '04aa',
  passkeyCredentialId: 'cred',
} as unknown as StoredAccount

describe('dApp session requests', () => {
  beforeEach(async () => {
    vi.stubEnv('PLASMO_PUBLIC_CONTEXT_RULES_ENABLED', 'true')
    state.accounts = [passkeyAccount]
    state.activeAccountId = 'acc'
    state.permissions = { [ORIGIN]: ['getPublicKey'] }
    state.grants = []
    await resetDappApprovalSessionForTests()
  })
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('refuses when the feature flag is off', async () => {
    vi.stubEnv('PLASMO_PUBLIC_CONTEXT_RULES_ENABLED', '')
    await expect(enqueueDappSessionRequest(ORIGIN, REQUEST)).rejects.toMatchObject({
      code: 'unsupported_method',
    })
  })

  it('refuses a site that is not connected', async () => {
    state.permissions = {}
    await expect(enqueueDappSessionRequest(ORIGIN, REQUEST)).rejects.toMatchObject({
      code: 'not_connected',
    })
  })

  it('refuses multisig wallets', async () => {
    state.accounts = [{ ...passkeyAccount, mode: 'multisig' } as StoredAccount]
    await expect(enqueueDappSessionRequest(ORIGIN, REQUEST)).rejects.toMatchObject({
      code: 'not_supported',
    })
  })

  it('refuses a session on the wallet itself', async () => {
    await expect(
      enqueueDappSessionRequest(ORIGIN, { ...REQUEST, targetContract: WALLET })
    ).rejects.toMatchObject({ code: 'target_not_allowed' })
  })

  it('queues the request bound to the active wallet', async () => {
    const { requestId, status } = await enqueueDappSessionRequest(ORIGIN, REQUEST)
    expect(status).toBe('awaiting_user')
    const record = await getDappRequest(requestId)
    expect(record).toMatchObject({
      kind: 'sessionGrant',
      origin: ORIGIN,
      sessionRequest: REQUEST,
      sessionAccountAddress: WALLET,
      status: 'awaiting_user',
    })
  })

  it('approves: signs the stored request, settles with the rule id, remembers the grant', async () => {
    const { requestId } = await enqueueDappSessionRequest(ORIGIN, REQUEST)
    const execute = vi.fn().mockResolvedValue({ ruleId: 7, validUntilLedger: 1234 })
    const res = await approveDappSessionRequest(requestId, { execute, now: () => 1_000 })

    expect(execute).toHaveBeenCalledWith(
      {
        kind: 'session_create',
        targetContract: TARGET,
        sessionPublicKey: 'a'.repeat(64),
        allowedFns: ['play'],
        durationSeconds: 3600,
      },
      { activeAccount: passkeyAccount }
    )
    expect(res).toEqual({ ruleId: 7, validUntilLedger: 1234, smartAccountAddress: WALLET })
    const record = await getDappRequest(requestId)
    expect(record).toMatchObject({ status: 'approved', sessionResult: res })
    expect(await sessionGrantOrigins(WALLET)).toEqual([{ ruleId: 7, origin: ORIGIN }])
    expect(state.grants[0]).toMatchObject({ expiresAt: 1_000 + 3_600_000 })
  })

  it('reports alreadyConfigured without a new signature', async () => {
    const { requestId } = await enqueueDappSessionRequest(ORIGIN, REQUEST)
    const execute = vi
      .fn()
      .mockResolvedValue({ ruleId: 3, alreadyConfigured: true, validUntilLedger: 99 })
    const res = await approveDappSessionRequest(requestId, { execute })
    expect(res).toMatchObject({ ruleId: 3, alreadyConfigured: true, validUntilLedger: 99 })
  })

  it('on failure goes back to the review so the user can retry or reject', async () => {
    const { requestId } = await enqueueDappSessionRequest(ORIGIN, REQUEST)
    const execute = vi.fn().mockRejectedValue(Object.assign(new Error('cancelled'), { code: 'x' }))
    await expect(approveDappSessionRequest(requestId, { execute })).rejects.toThrow('cancelled')
    expect((await getDappRequest(requestId))?.status).toBe('awaiting_user')
    expect(state.grants).toEqual([])
  })

  it('a closing popup cannot reject a grant that is being signed', async () => {
    const { requestId } = await enqueueDappSessionRequest(ORIGIN, REQUEST)
    let rejectDuringSigning: Promise<unknown> | undefined
    const execute = vi.fn().mockImplementation(async () => {
      rejectDuringSigning = resolveDappRequestDecision({ requestId, approved: false })
      await rejectDuringSigning
      return { ruleId: 9, validUntilLedger: 5 }
    })
    await approveDappSessionRequest(requestId, { execute })
    expect((await getDappRequest(requestId))?.status).toBe('approved')
  })

  it('refuses to approve twice', async () => {
    const { requestId } = await enqueueDappSessionRequest(ORIGIN, REQUEST)
    const execute = vi.fn().mockResolvedValue({ ruleId: 1, validUntilLedger: 1 })
    await approveDappSessionRequest(requestId, { execute })
    await expect(approveDappSessionRequest(requestId, { execute })).rejects.toMatchObject({
      code: 'already_handled',
    })
  })

  it('getSessions returns only this origin’s grants', async () => {
    state.grants = [
      {
        origin: ORIGIN,
        ruleId: 1,
        smartAccountAddress: WALLET,
        targetContract: TARGET,
        allowedFns: ['play'],
        expiresAt: Date.parse('2030-01-01T00:00:00Z'),
        createdAt: 0,
      },
      {
        origin: 'https://other.example',
        ruleId: 2,
        smartAccountAddress: WALLET,
        targetContract: TARGET,
        allowedFns: ['x'],
        expiresAt: Date.parse('2030-01-01T00:00:00Z'),
        createdAt: 0,
      },
    ]
    expect(await dappSessionsForOrigin(ORIGIN)).toEqual([
      {
        ruleId: 1,
        smartAccountAddress: WALLET,
        targetContract: TARGET,
        allowedFns: ['play'],
        expiresAtEstimate: '2030-01-01T00:00:00.000Z',
      },
    ])
  })

  it('tracks revoke and extend of a granted session', async () => {
    state.grants = [
      {
        origin: ORIGIN,
        ruleId: 4,
        smartAccountAddress: WALLET,
        targetContract: TARGET,
        allowedFns: ['play'],
        expiresAt: 10,
        createdAt: 0,
      },
    ]
    await noteSessionRuleChange(
      WALLET,
      { kind: 'extend', ruleKind: 'session', ruleId: 4, durationSeconds: 60 },
      1_000
    )
    expect(state.grants[0]?.expiresAt).toBe(61_000)
    await noteSessionRuleChange(WALLET, { kind: 'revoke', ruleKind: 'session', ruleId: 4 })
    expect(state.grants).toEqual([])
  })
})
