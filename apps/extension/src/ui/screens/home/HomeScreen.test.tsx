// @vitest-environment jsdom

import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

import type { HistoryItemVm } from '../../types/history'
import { HomeScreen } from '../HomeScreen'
import { formatChangePercent, formatHomeBalance } from './components/HomeBalanceOverview'

const G_TO = 'GCK7AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA9XQ2'
const G_FROM = 'GELLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAELLA'

function makeItem(overrides: Partial<HistoryItemVm> = {}): HistoryItemVm {
  return {
    id: 'tx-1',
    kind: 'sent',
    asset: 'Stellar',
    assetCode: 'XLM',
    status: 'pending',
    timeLabel: '2m ago',
    amountLabel: '-1.00 XLM',
    amountUsd: '650',
    transactionHash: 'abc',
    createdAt: new Date().toISOString(),
    from: 'CSELF',
    to: G_TO,
    ...overrides,
  }
}

beforeEach(() => {
  ;(globalThis as { chrome?: unknown }).chrome = {
    storage: {
      local: {
        get: vi.fn(async () => ({
          'latch.addressBook': [{ id: '1', name: 'Ella', address: G_FROM }],
        })),
        set: vi.fn(async () => {}),
      },
    },
  }
})

afterEach(() => {
  cleanup()
})

function renderHome(props: Partial<React.ComponentProps<typeof HomeScreen>> = {}) {
  return render(
    <HomeScreen
      accountName="Account 1"
      accountAddress="CCK7ZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZ9XQ2"
      onOpenSettings={() => {}}
      onOpenHistory={() => {}}
      onOpenSwap={() => {}}
      recentActivity={[]}
      {...props}
    />
  )
}

describe('home balance formatting', () => {
  it('shows real totals, zero as 0.00, and — without prices', () => {
    expect(formatHomeBalance('74560.00')).toBe('$74,560')
    expect(formatHomeBalance('12.5')).toBe('$12.50')
    expect(formatHomeBalance('0.00')).toBe('0.00')
    expect(formatHomeBalance(null)).toBe('—')
  })

  it('formats the 24h change with one decimal and a sign', () => {
    expect(formatChangePercent('-3.14')).toBe('-3.1%')
    expect(formatChangePercent('2')).toBe('+2.0%')
    expect(formatChangePercent('0.00')).toBe('0.0%')
  })
})

describe('HomeScreen', () => {
  it('renders the funded balance and change from props', () => {
    renderHome({
      totalBalanceUsd: '1234.56',
      balanceChange24h: { usd: '-40.10', percent: '-3.14' },
    })
    expect(screen.getByText('$1,234.56')).toBeTruthy()
    expect(screen.getByText('~40.10')).toBeTruthy()
    expect(screen.getByText('-3.1%')).toBeTruthy()
    expect(screen.getByText('CCK7...9XQ2')).toBeTruthy()
  })

  it('shows the empty state with no activity', () => {
    renderHome()
    expect(screen.getByText('No Activity Yet')).toBeTruthy()
  })

  it('renders sent and received cards from history data', async () => {
    renderHome({
      recentActivity: [
        makeItem(),
        makeItem({
          id: 'tx-2',
          kind: 'received',
          status: 'completed',
          from: G_FROM,
          to: 'CSELF',
          amountUsd: null,
          amountLabel: '+25.00 XLM',
        }),
      ],
    })
    expect(screen.getByText('Sent')).toBeTruthy()
    expect(screen.getByText('To: GCK7...9XQ2')).toBeTruthy()
    expect(screen.getByText('$650.00')).toBeTruthy()
    expect(screen.getByText('Pending')).toBeTruthy()
    expect(screen.getByText('Received')).toBeTruthy()
    expect(await screen.findByText('From: Ella')).toBeTruthy()
    expect(screen.getByText('25.00 XLM')).toBeTruthy()
    expect(screen.getByText('Completed')).toBeTruthy()
  })
})
