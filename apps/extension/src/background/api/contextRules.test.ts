import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  buildAllowance,
  buildAllowanceLimit,
  buildExtendRule,
  buildRevokeRule,
  buildSession,
  confirmRuleChange,
  listContextRules,
} from './contextRules'

const BASE = 'https://latch-backend.onrender.com'
const ACCOUNT = 'CDBBGLSWWHWK52REY7GK5HWAQGAJJ4GP5O75LOM3F4INN6W4KT6DPBVY'
const PASSKEY = {
  signerType: 'passkey' as const,
  keyDataHex: 'ab12',
  callerCredentialId: 'cred-a',
}
const DELEGATED = { signerType: 'delegated' as const, gAddress: 'GABC' }

function respond(body: unknown, status = 200) {
  return vi.fn(async (_url: string, _init?: RequestInit) => ({
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers(),
    async text() {
      return JSON.stringify(body)
    },
  }))
}

function lastCall(fetchMock: ReturnType<typeof respond>) {
  const [url, init] = fetchMock.mock.calls.at(-1)!
  return { url, method: init?.method, body: init?.body ? JSON.parse(String(init.body)) : undefined }
}

const TX_BUILD = {
  ruleValidUntil: 123,
  txXdr: 'AAA',
  authEntryXdr: 'BBB',
  contextRuleId: 0,
  authDigestHex: 'cc',
  validUntilLedger: 99,
  submitMethod: 'webauthn',
}

describe('context rules API', () => {
  beforeEach(() => {
    vi.stubEnv('PLASMO_PUBLIC_LATCH_API_URL', BASE)
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('lists rules with callerCredentialId in the query for passkey wallets', async () => {
    const fetchMock = respond({ rules: [{ ruleId: 0, purpose: 'admin' }] })
    vi.stubGlobal('fetch', fetchMock)

    const res = await listContextRules({
      smartAccountAddress: ACCOUNT,
      callerCredentialId: 'cred-a',
    })

    const call = lastCall(fetchMock)
    expect(call.url).toBe(
      `${BASE}/api/smart-account/rules?smartAccountAddress=${ACCOUNT}&callerCredentialId=cred-a`
    )
    expect(call.method).toBe('GET')
    expect(res.rules).toHaveLength(1)
  })

  it('lists rules without callerCredentialId for seed wallets, and tolerates a missing list', async () => {
    const fetchMock = respond({})
    vi.stubGlobal('fetch', fetchMock)

    const res = await listContextRules({ smartAccountAddress: ACCOUNT })

    expect(lastCall(fetchMock).url).toBe(
      `${BASE}/api/smart-account/rules?smartAccountAddress=${ACCOUNT}`
    )
    expect(res.rules).toEqual([])
  })

  it('builds a session with the signer block and no network field', async () => {
    const fetchMock = respond(TX_BUILD)
    vi.stubGlobal('fetch', fetchMock)

    const res = await buildSession({
      ...PASSKEY,
      smartAccountAddress: ACCOUNT,
      targetContract: 'CTARGET',
      sessionPublicKeyHex: 'aa'.repeat(32),
      allowedFns: ['swap'],
      durationSeconds: 3600,
      network: 'testnet',
    })

    const call = lastCall(fetchMock)
    expect(call.url).toBe(`${BASE}/api/smart-account/sessions`)
    expect(call.method).toBe('POST')
    expect(call.body).toEqual({
      ...PASSKEY,
      smartAccountAddress: ACCOUNT,
      targetContract: 'CTARGET',
      sessionPublicKeyHex: 'aa'.repeat(32),
      allowedFns: ['swap'],
      durationSeconds: 3600,
    })
    expect(res).toMatchObject({ txXdr: 'AAA', ruleValidUntil: 123 })
  })

  it('builds an allowance and returns the alreadyConfigured shape untouched', async () => {
    const fetchMock = respond({
      alreadyConfigured: true,
      ruleId: 4,
      ruleValidUntil: 500,
      expiryDiffers: true,
    })
    vi.stubGlobal('fetch', fetchMock)

    const res = await buildAllowance({
      ...DELEGATED,
      smartAccountAddress: ACCOUNT,
      assetId: 'usdc',
      spenderPublicKeyHex: 'bb'.repeat(32),
      limit: '10.5',
      period: 'day',
      durationSeconds: 86400,
    })

    const call = lastCall(fetchMock)
    expect(call.url).toBe(`${BASE}/api/smart-account/allowances`)
    expect(call.body).toMatchObject({ signerType: 'delegated', gAddress: 'GABC', limit: '10.5' })
    expect(res).toEqual({
      alreadyConfigured: true,
      ruleId: 4,
      ruleValidUntil: 500,
      expiryDiffers: true,
    })
  })

  it('changes an allowance limit with PUT', async () => {
    const fetchMock = respond(TX_BUILD)
    vi.stubGlobal('fetch', fetchMock)

    await buildAllowanceLimit(7, { ...PASSKEY, smartAccountAddress: ACCOUNT, limit: '20' })

    const call = lastCall(fetchMock)
    expect(call.url).toBe(`${BASE}/api/smart-account/allowances/7`)
    expect(call.method).toBe('PUT')
    expect(call.body).toMatchObject({ limit: '20', callerCredentialId: 'cred-a' })
  })

  it('extends sessions and allowances on their own paths', async () => {
    const fetchMock = respond(TX_BUILD)
    vi.stubGlobal('fetch', fetchMock)

    await buildExtendRule('session', 3, {
      ...PASSKEY,
      smartAccountAddress: ACCOUNT,
      durationSeconds: 600,
    })
    expect(lastCall(fetchMock)).toMatchObject({
      url: `${BASE}/api/smart-account/sessions/3/extend`,
      method: 'POST',
    })

    await buildExtendRule('allowance', 4, {
      ...PASSKEY,
      smartAccountAddress: ACCOUNT,
      durationSeconds: 600,
    })
    expect(lastCall(fetchMock).url).toBe(`${BASE}/api/smart-account/allowances/4/extend`)
  })

  it('revokes with DELETE and a JSON body', async () => {
    const fetchMock = respond(TX_BUILD)
    vi.stubGlobal('fetch', fetchMock)

    await buildRevokeRule('allowance', 9, { ...PASSKEY, smartAccountAddress: ACCOUNT })

    const [, init] = fetchMock.mock.calls.at(-1)!
    expect((init?.headers as Record<string, string>)['content-type']).toBe('application/json')
    expect(lastCall(fetchMock)).toEqual({
      url: `${BASE}/api/smart-account/allowances/9`,
      method: 'DELETE',
      body: { ...PASSKEY, smartAccountAddress: ACCOUNT },
    })
  })

  it('confirms with callerCredentialId', async () => {
    const fetchMock = respond({ confirmed: true, function: 'add_context_rule', ruleId: 12 })
    vi.stubGlobal('fetch', fetchMock)

    const res = await confirmRuleChange({
      smartAccountAddress: ACCOUNT,
      txHash: 'hash',
      callerCredentialId: 'cred-a',
    })

    expect(lastCall(fetchMock)).toEqual({
      url: `${BASE}/api/smart-account/rules/confirm`,
      method: 'POST',
      body: { smartAccountAddress: ACCOUNT, txHash: 'hash', callerCredentialId: 'cred-a' },
    })
    expect(res.ruleId).toBe(12)
  })

  it('surfaces typed errors', async () => {
    vi.stubGlobal(
      'fetch',
      respond({ error: 'busy', code: 'rule_change_pending', message: 'busy' }, 409)
    )
    await expect(
      buildSession({
        ...PASSKEY,
        smartAccountAddress: ACCOUNT,
        targetContract: 'C',
        sessionPublicKeyHex: 'aa'.repeat(32),
        allowedFns: ['f'],
        durationSeconds: 600,
      })
    ).rejects.toMatchObject({ status: 409, code: 'rule_change_pending' })
  })
})
