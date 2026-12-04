// @vitest-environment jsdom

import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

import type { SmartAccountBalanceRow } from '@latch/types'

import type { HistoryItemVm } from '../../types/history'
import { recentSendRecipients } from './recentRecipients'
import { SendSelectRecipientScreen } from './SendSelectRecipientScreen'
import { SendSelectTokenScreen } from './SendSelectTokenScreen'

const G1 = 'GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN7'
const G2 = 'GBRPYHIL2CI3FNQ4BXLFMNDLFJUNPU2HY3ZMFSHONUCEOASW7QC7OX2H'

afterEach(() => cleanup())

describe('SendSelectTokenScreen', () => {
  const tokens: SmartAccountBalanceRow[] = [
    {
      code: 'XLM',
      sacContractId: 'CXLM',
      amount: '12.5',
      balanceUsd: '3.75',
      priceUsd: 0.3,
      change24hPercent: 0.52,
    },
    { code: 'USDC', issuer: 'GISSUER', sacContractId: 'CUSDC', amount: '0' },
  ]

  it('lists funded assets with price, 24h change, USD balance and amount', () => {
    const onSelect = vi.fn()
    render(
      <SendSelectTokenScreen
        tokens={tokens}
        loading={false}
        error={null}
        onBack={() => {}}
        onSelectToken={onSelect}
      />
    )
    expect(screen.getByText('Send Token')).toBeTruthy()
    expect(screen.getByText('Assets')).toBeTruthy()
    expect(screen.getByText('Wallet Balance')).toBeTruthy()
    expect(screen.getByText('Stellar')).toBeTruthy()
    expect(screen.getByText('$0.30')).toBeTruthy()
    expect(screen.getByText('+0.5%')).toBeTruthy()
    expect(screen.getByText('$3.75')).toBeTruthy()
    expect(screen.getByText('12.5 XLM')).toBeTruthy()
    expect(screen.queryByText('USDC')).toBeNull()
    fireEvent.click(screen.getByText('Stellar'))
    expect(onSelect).toHaveBeenCalledWith(tokens[0])
  })
})

describe('SendSelectRecipientScreen', () => {
  beforeEach(() => {
    vi.stubGlobal('chrome', {
      storage: {
        local: {
          get: vi.fn(async () => ({
            'latch.addressBook': [{ id: '1', name: 'Ella Wallet', address: G1 }],
          })),
          set: vi.fn(async () => {}),
        },
      },
    })
  })

  it('shows address book and most recent rows, and gates Continue on a valid address', async () => {
    const onContinue = vi.fn()
    const onChange = vi.fn()
    const { rerender } = render(
      <SendSelectRecipientScreen
        recipientAddress=""
        recentRecipients={[G2]}
        knownNamesByAddress={{ [G2]: 'My Wallet' }}
        onRecipientChange={onChange}
        onBack={() => {}}
        onContinue={onContinue}
      />
    )
    expect(screen.getByText('Recipient Details')).toBeTruthy()
    await waitFor(() => expect(screen.getByText('Address Book')).toBeTruthy())
    expect(screen.getByText('EW')).toBeTruthy()
    expect(screen.getByText('Most Recent')).toBeTruthy()
    expect(screen.getByText('MW')).toBeTruthy()
    const cont = screen.getByRole('button', { name: 'Continue' }) as HTMLButtonElement
    expect(cont.disabled).toBe(true)

    fireEvent.click(screen.getByText('Ella Wallet'))
    expect(onChange).toHaveBeenCalledWith(G1, 'Ella Wallet')
    expect(onContinue).toHaveBeenCalledTimes(1)

    rerender(
      <SendSelectRecipientScreen
        recipientAddress={G2}
        recentRecipients={[]}
        knownNamesByAddress={{}}
        onRecipientChange={onChange}
        onBack={() => {}}
        onContinue={onContinue}
      />
    )
    expect((screen.getByRole('button', { name: 'Continue' }) as HTMLButtonElement).disabled).toBe(
      false
    )
  })
})

describe('recentSendRecipients', () => {
  const item = (over: Partial<HistoryItemVm>): HistoryItemVm =>
    ({
      id: Math.random().toString(),
      kind: 'sent',
      direction: 'sent',
      to: G1,
      ...over,
    }) as HistoryItemVm

  it('keeps unique outgoing recipients newest first, skipping receives and swaps', () => {
    expect(
      recentSendRecipients([
        item({ to: G2 }),
        item({ kind: 'received', direction: 'received', to: G1 }),
        item({ kind: 'swap', to: G1 }),
        item({ to: G2 }),
        item({ to: G1 }),
      ])
    ).toEqual([G2, G1])
  })
})
