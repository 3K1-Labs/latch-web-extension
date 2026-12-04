// @vitest-environment jsdom

import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

import type { SendDraft } from '../../types/send'
import { SendFailureScreen } from './SendFailureScreen'
import { SendSuccessScreen } from './SendSuccessScreen'

afterEach(() => cleanup())

const ADDR = 'GAE643AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAE16C'
const draft = {
  token: { code: 'XLM', sacContractId: 'C', amount: '10' },
  recipientAddress: ADDR,
  recipientName: 'Crownz Wallet',
  amount: '0.000345',
  inputMode: 'crypto',
} as SendDraft

describe('SendSuccessScreen', () => {
  it('shows the sent amount and recipient, with home and explorer actions', () => {
    const onContinue = vi.fn()
    const onViewReceipt = vi.fn()
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    render(
      <SendSuccessScreen
        surface="popup"
        draft={draft}
        result={{ status: 'success', hash: 'abc' }}
        priceUsd={null}
        onBack={() => {}}
        onClose={() => {}}
        onContinue={onContinue}
        onViewReceipt={onViewReceipt}
      />
    )
    expect(screen.getByText('Token Sent!')).toBeTruthy()
    expect(
      screen.getByText('0.000345XLM was successfully sent to Crownz Wallet {GAE643...E16C}')
    ).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Back to Home' }))
    expect(onContinue).toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'View Transaction' }))
    expect(onViewReceipt).toHaveBeenCalled()
    expect(open).toHaveBeenCalledWith(
      expect.stringContaining('/tx/abc'),
      '_blank',
      'noopener,noreferrer'
    )
    open.mockRestore()
  })

  it('multisig proposal: no explorer link, primary opens the proposal', () => {
    render(
      <SendSuccessScreen
        surface="popup"
        draft={draft}
        result={{ status: 'success', proposalId: 'p1' }}
        priceUsd={null}
        onBack={() => {}}
        onClose={() => {}}
        onContinue={() => {}}
        onViewReceipt={() => {}}
      />
    )
    expect(screen.getByText('Proposal Created!')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'View Proposal' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'View Transaction' })).toBeNull()
  })
})

describe('SendFailureScreen', () => {
  it('shows the failed amount, error detail and Try Again', () => {
    const onTryAgain = vi.fn()
    const onClose = vi.fn()
    render(
      <SendFailureScreen
        surface="popup"
        draft={{ ...draft, recipientName: undefined }}
        errorDetail="Insufficient balance"
        priceUsd={null}
        onBack={() => {}}
        onClose={onClose}
        onTryAgain={onTryAgain}
      />
    )
    expect(screen.getByText('Token not Sent!')).toBeTruthy()
    expect(screen.getByText('0.000345XLM failed to send to {GAE643...E16C}')).toBeTruthy()
    expect(screen.getByText('Insufficient balance')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Try Again' }))
    expect(onTryAgain).toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalled()
  })
})
