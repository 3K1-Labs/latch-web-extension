// @vitest-environment jsdom
import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { ContextRule, StoredAccount } from '@latch/types'

import { AccessRulesScreen } from './AccessRulesScreen'
import { RuleDetailSheet } from './components/RuleDetailSheet'
import { describeRule, groupRules, type RuleAsset } from './ruleDisplay'

const USDC: RuleAsset = {
  assetId: 'USDC',
  code: 'USDC',
  decimals: 7,
  contractId: 'CUSDC',
  iconUrl: null,
}
const ME = {
  id: 'p',
  mode: 'passkey',
  smartAccountAddress: 'CME',
  passkeyKeyDataHex: 'aa'.repeat(77),
} as unknown as StoredAccount

const rule = (patch: Partial<ContextRule>): ContextRule => ({
  ruleId: 0,
  name: '',
  purpose: 'admin',
  scopeKind: 'default',
  scopeTarget: null,
  signers: [],
  policies: [],
  validUntilLedger: null,
  expiresAtEstimate: null,
  expired: false,
  ...patch,
})

const RULES: ContextRule[] = [
  rule({
    ruleId: 0,
    purpose: 'admin',
    signers: [{ kind: 'webauthn', keyDataHex: 'aa'.repeat(77) }],
  }),
  rule({ ruleId: 1, purpose: 'send', scopeKind: 'call_contract', scopeTarget: 'CUSDC' }),
  rule({
    ruleId: 2,
    purpose: 'allowance',
    scopeKind: 'call_contract',
    scopeTarget: 'CUSDC',
    signers: [{ kind: 'ed25519', keyDataHex: '3f'.repeat(32) }],
    policies: [
      {
        kind: 'spending_limit',
        address: 'CPOL',
        policyId: 1,
        spendingLimit: {
          limitRaw: '100000000',
          periodLedgers: 17280,
          spentInWindowRaw: '60000000',
        },
      },
    ],
    expiresAtEstimate: '2099-01-01T00:00:00Z',
  }),
  rule({
    ruleId: 3,
    purpose: 'session',
    scopeTarget: 'CDAPP',
    expired: true,
    policies: [{ kind: 'session', address: 'CS', policyId: 2, allowedFns: ['swap', 'deposit'] }],
  }),
  rule({
    ruleId: 4,
    purpose: 'unknown',
    policies: [{ kind: 'unknown', address: 'CX', policyId: 3 }],
  }),
]

function viewsFor(account: StoredAccount = ME) {
  const views = RULES.map((r) => describeRule(r, { assets: [USDC], activeAccount: account }))
  const byId = new Map(views.map((v) => [v.ruleId, v]))
  return {
    views,
    groups: groupRules(RULES).map((g) => ({
      ...g,
      rules: g.rules.map((r) => byId.get(r.ruleId)!),
    })),
  }
}

function renderScreen(overrides: Partial<React.ComponentProps<typeof AccessRulesScreen>> = {}) {
  const props: React.ComponentProps<typeof AccessRulesScreen> = {
    status: 'ready',
    groups: viewsFor().groups,
    canGrant: true,
    isMultisig: false,
    pendingConfirm: false,
    onBack: vi.fn(),
    onGrantAllowance: vi.fn(),
    onOpenRule: vi.fn(),
    onVerify: vi.fn(),
    onRetry: vi.fn(),
    onFinishPending: vi.fn(),
    ...overrides,
  }
  render(<AccessRulesScreen {...props} />)
  return props
}

describe('AccessRulesScreen', () => {
  afterEach(cleanup)

  it('groups mixed purposes and formats allowances without floats', () => {
    renderScreen()
    expect(screen.getByText('Allowances')).toBeTruthy()
    expect(screen.getByText('Sessions')).toBeTruthy()
    expect(screen.getByText('Your wallet keys')).toBeTruthy()
    expect(screen.getByText('Send & swap')).toBeTruthy()
    expect(screen.getByText('Other')).toBeTruthy()
    expect(screen.getByText('6 of 10 USDC per day')).toBeTruthy()
    expect(screen.getByText('Read only')).toBeTruthy()
  })

  it('marks expired rules', () => {
    renderScreen()
    expect(screen.getByText('Expired')).toBeTruthy()
  })

  it('shows an empty state', () => {
    renderScreen({ groups: [] })
    expect(screen.getByText('No rules found for this wallet.')).toBeTruthy()
  })

  it('shows the not-available state', () => {
    renderScreen({ status: 'unavailable', groups: [] })
    expect(screen.getByText(/not available yet on this network/)).toBeTruthy()
    expect(screen.queryByLabelText('Grant an allowance')).toBeNull()
  })

  it('shows the verify state and runs the proof', () => {
    const props = renderScreen({ status: 'verify', groups: [] })
    fireEvent.click(screen.getByText('Verify with passkey'))
    expect(props.onVerify).toHaveBeenCalled()
  })

  it('shows unknown_account as an error with retry', () => {
    const props = renderScreen({
      status: 'error',
      groups: [],
      error: "This wallet isn't recognised on this network.",
    })
    expect(screen.getByRole('alert').textContent).toMatch(/recognised/)
    fireEvent.click(screen.getByText('Try again'))
    expect(props.onRetry).toHaveBeenCalled()
  })

  it('hides granting for multisig wallets and explains why', () => {
    renderScreen({ canGrant: false, isMultisig: true })
    expect(screen.queryByLabelText('Grant an allowance')).toBeNull()
    expect(screen.getByText(/through proposals/)).toBeTruthy()
  })

  it('offers Finish for a pending confirm', () => {
    const props = renderScreen({ pendingConfirm: true })
    fireEvent.click(screen.getByText('Finish'))
    expect(props.onFinishPending).toHaveBeenCalled()
  })
})

describe('RuleDetailSheet actions', () => {
  afterEach(cleanup)

  const sheet = (ruleId: number, account: StoredAccount = ME) => {
    const view = viewsFor(account).views.find((v) => v.ruleId === ruleId)!
    const onSubmit = vi.fn()
    render(
      <RuleDetailSheet
        view={view}
        busy={false}
        error={null}
        onClose={vi.fn()}
        onSubmit={onSubmit}
      />
    )
    return onSubmit
  }

  it('offers no actions on admin, send or unknown rules', () => {
    for (const id of [0, 1, 4]) {
      sheet(id)
      expect(screen.queryByText('Revoke')).toBeNull()
      expect(screen.queryByText('Extend')).toBeNull()
      cleanup()
    }
  })

  it('labels the active key as you', () => {
    sheet(0)
    expect(screen.getByText('You')).toBeTruthy()
  })

  it('offers no actions to a multisig account', () => {
    sheet(2, { ...ME, mode: 'multisig' } as StoredAccount)
    expect(screen.queryByText('Revoke')).toBeNull()
  })

  it('changes an allowance limit after validating decimals', () => {
    const onSubmit = sheet(2)
    fireEvent.click(screen.getByText('Change limit'))
    fireEvent.change(screen.getByLabelText('Limit per period'), {
      target: { value: '1.123456789' },
    })
    expect(screen.getByRole('alert').textContent).toMatch(/7 decimal/)
    fireEvent.change(screen.getByLabelText('Limit per period'), { target: { value: '20' } })
    fireEvent.click(screen.getByText('Sign & save'))
    expect(onSubmit).toHaveBeenCalledWith({ kind: 'allowance_limit', ruleId: 2, limit: '20' })
  })

  it('extends and revokes a session', () => {
    const onSubmit = sheet(3)
    fireEvent.click(screen.getByText('Extend'))
    fireEvent.click(screen.getByText('7 Days'))
    fireEvent.click(screen.getByText('Sign & save'))
    expect(onSubmit).toHaveBeenCalledWith({
      kind: 'extend',
      ruleKind: 'session',
      ruleId: 3,
      durationSeconds: 604800,
    })
    fireEvent.click(screen.getByText('Back'))
    fireEvent.click(screen.getByText('Revoke'))
    fireEvent.click(screen.getAllByText('Revoke').at(-1)!)
    expect(onSubmit).toHaveBeenLastCalledWith({ kind: 'revoke', ruleKind: 'session', ruleId: 3 })
  })
})
