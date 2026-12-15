// @vitest-environment jsdom

import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

import type { SmartAccountBalanceRow } from '@latch/types'

import type { SendDraft } from '../../types/send'
import { SendEnterAmountScreen } from './SendEnterAmountScreen'
import { formatSummaryRecipient } from './SendSummaryFacts'

afterEach(() => cleanup())

const XLM: SmartAccountBalanceRow = {
  code: 'XLM',
  sacContractId: 'CXLM',
  amount: '10',
  decimals: 7,
}
const USDC: SmartAccountBalanceRow = {
  code: 'USDC',
  issuer: 'GISSUER',
  sacContractId: 'CUSDC',
  amount: '5',
  decimals: 7,
}
const EMPTY: SmartAccountBalanceRow = {
  code: 'EURC',
  issuer: 'GI',
  sacContractId: 'CE',
  amount: '0',
}

function renderScreen(draft: Partial<SendDraft>, onDraftChange = vi.fn(), onNext = vi.fn()) {
  render(
    <SendEnterAmountScreen
      surface="popup"
      draft={{ token: XLM, recipientAddress: 'G', amount: '', inputMode: 'crypto', ...draft }}
      tokens={[XLM, USDC, EMPTY]}
      priceUsd={0.5}
      onDraftChange={onDraftChange}
      onResolveMaxAmount={async () => '9.9'}
      onBack={() => {}}
      onNext={onNext}
    />
  )
  return { onDraftChange, onNext }
}

describe('SendEnterAmountScreen', () => {
  it('empty state: heading, grey 0, balance pill, no Send button', () => {
    renderScreen({})
    expect(screen.getByText('Select XLM')).toBeTruthy()
    expect(screen.getByText('10 XLM')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Send' })).toBeNull()
  })

  it('USD presets convert to token amounts', () => {
    const { onDraftChange } = renderScreen({})
    fireEvent.click(screen.getByRole('button', { name: '$100' }))
    expect(onDraftChange).toHaveBeenCalledWith({ amount: '200', inputMode: 'crypto' })
  })

  it('token switcher lists other funded tokens and resets the amount', () => {
    const { onDraftChange } = renderScreen({ amount: '1' })
    fireEvent.click(screen.getByRole('button', { name: /change token/ }))
    expect(screen.queryByText('EURC')).toBeNull()
    fireEvent.click(screen.getByText('USDC'))
    expect(onDraftChange).toHaveBeenCalledWith({ token: USDC, amount: '', inputMode: 'crypto' })
  })

  it('Send is enabled within balance and disabled above it', () => {
    const { onNext } = renderScreen({ amount: '1' })
    const send = screen.getByRole('button', { name: 'Send' }) as HTMLButtonElement
    expect(send.disabled).toBe(false)
    fireEvent.click(send)
    expect(onNext).toHaveBeenCalled()
    cleanup()
    renderScreen({ amount: '11' })
    expect((screen.getByRole('button', { name: 'Send' }) as HTMLButtonElement).disabled).toBe(true)
  })
})

describe('formatSummaryRecipient', () => {
  it('formats name and short address like the design', () => {
    const addr = 'GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCHSKR'
    expect(formatSummaryRecipient(addr, 'My Wallet')).toBe('My Wallet (GAAZ...HSKR)')
    expect(formatSummaryRecipient(addr)).toBe('GAAZ...HSKR')
  })
})
