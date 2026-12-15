// @vitest-environment jsdom
import React from 'react'
import { StrKey } from '@stellar/stellar-sdk'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { GrantAllowanceFlow } from './GrantAllowanceFlow'
import type { RuleAsset } from './ruleDisplay'

const ASSETS: RuleAsset[] = [
  { assetId: 'native', code: 'XLM', decimals: 7, contractId: 'CXLM' },
  { assetId: 'USDC', code: 'USDC', decimals: 2, contractId: 'CUSDC' },
]
const SPENDER_HEX = '3f'.repeat(32)
const SPENDER_G = StrKey.encodeEd25519PublicKey(Buffer.from(SPENDER_HEX, 'hex'))

function fill(spender: string, limit = '10.5', durationLabel = '1 Day') {
  fireEvent.click(screen.getByText('USDC'))
  fireEvent.change(screen.getByLabelText('Limit per period'), { target: { value: limit } })
  fireEvent.click(screen.getByText('Week'))
  fireEvent.click(screen.getByText(durationLabel))
  fireEvent.change(screen.getByLabelText('Spender key'), { target: { value: spender } })
}

describe('GrantAllowanceFlow', () => {
  afterEach(cleanup)

  it('validates the spender key format', () => {
    render(
      <GrantAllowanceFlow
        assets={ASSETS}
        busy={false}
        error={null}
        onBack={vi.fn()}
        onSubmit={vi.fn()}
      />
    )
    fill('SBADSECRETKEY')
    expect(screen.getByRole('alert').textContent).toMatch(/G-address or a 64-character hex/)
    expect((screen.getByText('Continue') as HTMLButtonElement).disabled).toBe(true)
  })

  it('validates decimals per token', () => {
    render(
      <GrantAllowanceFlow
        assets={ASSETS}
        busy={false}
        error={null}
        onBack={vi.fn()}
        onSubmit={vi.fn()}
      />
    )
    fill(SPENDER_G, '1.234')
    expect(screen.getByRole('alert').textContent).toMatch(/2 decimal/)
  })

  it('clamps a custom duration and submits the op from review', () => {
    const onSubmit = vi.fn()
    render(
      <GrantAllowanceFlow
        assets={ASSETS}
        busy={false}
        error={null}
        onBack={vi.fn()}
        onSubmit={onSubmit}
      />
    )
    fill(SPENDER_G, '10.50', 'Custom')
    fireEvent.change(screen.getByLabelText('Custom duration in hours'), {
      target: { value: '9999' },
    })
    fireEvent.click(screen.getByText('Continue'))
    expect(screen.getByText(/pays their own network fees/)).toBeTruthy()
    fireEvent.click(screen.getByText('Sign & grant'))
    expect(onSubmit).toHaveBeenCalledWith({
      kind: 'allowance_create',
      assetId: 'USDC',
      spenderPublicKey: SPENDER_G,
      limit: '10.5',
      period: 'week',
      durationSeconds: 2_592_000,
    })
  })

  it('accepts a 64-hex spender key', () => {
    const onSubmit = vi.fn()
    render(
      <GrantAllowanceFlow
        assets={ASSETS}
        busy={false}
        error={null}
        onBack={vi.fn()}
        onSubmit={onSubmit}
      />
    )
    fill(SPENDER_HEX)
    fireEvent.click(screen.getByText('Continue'))
    fireEvent.click(screen.getByText('Sign & grant'))
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      spenderPublicKey: SPENDER_HEX,
      durationSeconds: 86_400,
    })
  })
})
