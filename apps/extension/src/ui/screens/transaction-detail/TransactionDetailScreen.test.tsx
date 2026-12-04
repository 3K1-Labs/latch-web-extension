// @vitest-environment jsdom
import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { buildTransactionDetail } from '../../lib/historyFormat'
import type { HistoryItemVm } from '../../types/history'
import { TransactionDetailScreen } from './TransactionDetailScreen'

afterEach(cleanup)

const HASH = '6a4a1f0c2b9d3e8f7a6b5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e0f9a8b7c95670d'
const FROM = 'GBQ2XKZXV3BBRSLHQ6V4YGQGFJMF5W2GZQK6ZYH2BXKXJZ7E3UZZ7K'
const TO = 'CA7QYNF7SOWQ3GLR2BGMZEHXAVIRZA4KVWLTJJFC7MGXUA74P7UJ9XQ2'

function item(overrides: Partial<HistoryItemVm> = {}): HistoryItemVm {
  return {
    id: '1',
    kind: 'received',
    asset: 'USDC',
    assetCode: 'USDC',
    status: 'completed',
    timeLabel: '',
    amountLabel: '+1,505.00 USDC',
    amountUsd: '+$1,504.10',
    transactionHash: HASH,
    createdAt: '2026-11-08T20:08:00Z',
    from: FROM,
    to: TO,
    direction: 'received',
    ...overrides,
  }
}

describe('buildTransactionDetail', () => {
  it('uses the row amount and USD value without sign or code', () => {
    const d = buildTransactionDetail(item(), 'Stellar Testnet')
    expect(d.amount).toBe('1,505.00')
    expect(d.amountUsd).toBe('$1,504.10')
  })

  it('leaves the USD value out when the token has no price', () => {
    expect(buildTransactionDetail(item({ amountUsd: null }), 'x').amountUsd).toBeNull()
  })
})

describe('TransactionDetailScreen', () => {
  it('shows the real amount, steps, hash link, addresses and network', () => {
    const onBack = vi.fn()
    render(
      <TransactionDetailScreen
        surface="popup"
        detail={buildTransactionDetail(item(), 'Stellar Testnet')}
        network="mainnet"
        onBack={onBack}
      />
    )
    expect(screen.getByText('Transaction Details')).toBeTruthy()
    expect(screen.getByText('1,505.00')).toBeTruthy()
    expect(screen.getByText('$1,504.10')).toBeTruthy()
    for (const step of ['Initiated', 'Submitted', 'Confirmed']) {
      expect(screen.getByText(step)).toBeTruthy()
    }
    expect(screen.getByText('6a4a1f...95670d')).toBeTruthy()
    expect(screen.getByLabelText('View on Stellar Expert').getAttribute('href')).toBe(
      `https://stellar.expert/explorer/public/tx/${HASH}`
    )
    expect(screen.getByText('GBQ2XK...3UZZ7K')).toBeTruthy()
    expect(screen.getByText('CA7QYN...UJ9XQ2')).toBeTruthy()
    expect(screen.getByText('Stellar Testnet')).toBeTruthy()
    // No made-up fee or block number.
    expect(screen.queryByText('Network Fee')).toBeNull()
    expect(screen.queryByText('Block Number')).toBeNull()

    fireEvent.click(screen.getByLabelText('Back'))
    expect(onBack).toHaveBeenCalled()
  })
})
