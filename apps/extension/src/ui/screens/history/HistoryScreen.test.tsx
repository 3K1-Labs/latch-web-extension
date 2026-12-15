/**
 * Screen smoke test template (issue #38):
 * - Put `// @vitest-environment jsdom` at the top of the file.
 * - Render a screen that already takes props (HistoryScreen is the example).
 * - Pass data in; do not fetch, sign, or mount LatchRoot.
 * - Assert visible text with screen.getByText; call cleanup() after each test.
 * - Run: pnpm --filter @latch/extension test
 */
// @vitest-environment jsdom

import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

import { pairSwapLegs } from '../../lib/historyFormat'
import type { HistoryItemVm, HistorySectionVm } from '../../types/history'
import { isWithinDateRange } from './HistoryDateFilters'
import { HistoryScreen } from './HistoryScreen'

afterEach(() => {
  cleanup()
})

function makeItem(overrides: Partial<HistoryItemVm> = {}): HistoryItemVm {
  return {
    id: 'tx-1',
    kind: 'sent',
    asset: 'Sent XLM',
    assetCode: 'XLM',
    status: 'completed',
    timeLabel: '2m ago',
    amountLabel: '-1.00 XLM',
    amountUsd: null,
    transactionHash: 'abc123',
    createdAt: '2026-01-01T00:00:00Z',
    from: 'GFROM',
    to: 'GTO',
    ...overrides,
  }
}

describe('HistoryScreen', () => {
  const onBack = vi.fn()

  it('renders empty state when there are no sections', () => {
    render(
      <HistoryScreen surface="popup" sections={[]} loading={false} error={null} onBack={onBack} />
    )
    expect(screen.getByText('No Activity yet')).toBeTruthy()
    expect(screen.getByText('Fund your wallet & get started!')).toBeTruthy()
  })

  it('renders loading state', () => {
    render(
      <HistoryScreen surface="popup" sections={[]} loading={true} error={null} onBack={onBack} />
    )
    expect(screen.getByText('Loading transactions…')).toBeTruthy()
  })

  it('renders an error message', () => {
    render(
      <HistoryScreen
        surface="popup"
        sections={[]}
        loading={false}
        error="Could not load history"
        onBack={onBack}
      />
    )
    expect(screen.getByText('Could not load history')).toBeTruthy()
  })

  it('renders a sent card from history data', () => {
    const sections: HistorySectionVm[] = [
      { title: 'Today', items: [makeItem({ asset: 'Sent XLM' })] },
    ]
    render(
      <HistoryScreen
        surface="popup"
        sections={sections}
        loading={false}
        error={null}
        onBack={onBack}
      />
    )
    expect(screen.getByText('Transaction History')).toBeTruthy()
    expect(screen.getByText('Today')).toBeTruthy()
    expect(screen.getByText('Sent')).toBeTruthy()
    expect(screen.getByText('To: GTO')).toBeTruthy()
    expect(screen.getByText('1.00 XLM')).toBeTruthy()
    expect(screen.getByText('Completed')).toBeTruthy()
  })

  it('shows a paired swap as one card and filters by pill', () => {
    const swap = pairSwapLegs([
      makeItem({
        id: 'a',
        kind: 'swap',
        direction: 'sent',
        assetCode: 'XLM',
        transactionHash: 'h1',
        amountLabel: '-10.00 XLM',
      }),
      makeItem({
        id: 'b',
        kind: 'swap',
        direction: 'received',
        assetCode: 'USDC',
        transactionHash: 'h1',
        amountLabel: '+1.50 USDC',
        amountUsd: '+$1.50',
      }),
    ])
    expect(swap).toHaveLength(1)
    const sections: HistorySectionVm[] = [
      {
        title: 'Today',
        items: [
          ...swap,
          makeItem({ id: 'c', kind: 'received', from: 'GSENDER', amountLabel: '+2.00 XLM' }),
        ],
      },
    ]
    render(
      <HistoryScreen
        surface="popup"
        sections={sections}
        loading={false}
        error={null}
        onBack={onBack}
      />
    )
    expect(screen.getByText('Swap')).toBeTruthy()
    expect(screen.getByText('XLM → USDC')).toBeTruthy()
    expect(screen.getByText('$1.50')).toBeTruthy()
    expect(screen.getByText('Received')).toBeTruthy()

    fireEvent.click(screen.getByRole('tab', { name: 'Swaps' }))
    expect(screen.getByText('Swap')).toBeTruthy()
    expect(screen.queryByText('Received')).toBeNull()

    fireEvent.click(screen.getByRole('tab', { name: 'Receive' }))
    expect(screen.queryByText('Swap')).toBeNull()
    expect(screen.getByText('From: GSENDER')).toBeTruthy()
  })

  it('searches by counterparty address', () => {
    const sections: HistorySectionVm[] = [
      {
        title: 'Today',
        items: [makeItem({ id: '1', to: 'GALPHA' }), makeItem({ id: '2', to: 'GBRAVO' })],
      },
    ]
    render(
      <HistoryScreen
        surface="popup"
        sections={sections}
        loading={false}
        error={null}
        onBack={onBack}
      />
    )
    fireEvent.change(screen.getByLabelText('Search for transactions'), {
      target: { value: 'bravo' },
    })
    expect(screen.getByText('To: GBRAVO')).toBeTruthy()
    expect(screen.queryByText('To: GALPHA')).toBeNull()
  })

  it('opens the date filter page, applies a range, and clears it', () => {
    const onFiltersOpenChange = vi.fn()
    const sections: HistorySectionVm[] = [
      {
        title: 'November 1, 2026',
        items: [
          makeItem({ id: 'old', to: 'GOLD', createdAt: '2026-11-01T12:00:00' }),
          makeItem({ id: 'new', to: 'GNEW', createdAt: '2026-11-05T12:00:00' }),
        ],
      },
    ]
    const { container } = render(
      <HistoryScreen
        surface="popup"
        sections={sections}
        loading={false}
        error={null}
        onBack={onBack}
        onFiltersOpenChange={onFiltersOpenChange}
      />
    )

    fireEvent.click(screen.getByLabelText('Filters'))
    expect(onFiltersOpenChange).toHaveBeenLastCalledWith(true)
    expect(screen.getByText('Start Date')).toBeTruthy()
    expect(screen.getByText('End Date')).toBeTruthy()
    expect(screen.queryByRole('tablist')).toBeNull()

    const [start, end] = Array.from(container.querySelectorAll('input[type="date"]'))
    fireEvent.change(start!, { target: { value: '2026-11-04' } })
    fireEvent.change(end!, { target: { value: '2026-11-06' } })
    fireEvent.click(screen.getByText('Apply'))

    expect(onFiltersOpenChange).toHaveBeenLastCalledWith(false)
    expect(screen.getByText('To: GNEW')).toBeTruthy()
    expect(screen.queryByText('To: GOLD')).toBeNull()

    fireEvent.click(screen.getByLabelText('Filters'))
    fireEvent.click(screen.getByText('Clear all'))
    expect(screen.getByText('Start Date')).toBeTruthy()
    fireEvent.click(screen.getByLabelText('Back'))
    expect(screen.getByText('To: GOLD')).toBeTruthy()
    expect(onBack).not.toHaveBeenCalled()
  })

  it('shows the empty state when a range excludes every transaction', () => {
    const sections: HistorySectionVm[] = [
      { title: 'Today', items: [makeItem({ createdAt: '2026-11-01T12:00:00' })] },
    ]
    const { container } = render(
      <HistoryScreen
        surface="popup"
        sections={sections}
        loading={false}
        error={null}
        onBack={onBack}
      />
    )
    fireEvent.click(screen.getByLabelText('Filters'))
    const [start] = Array.from(container.querySelectorAll('input[type="date"]'))
    fireEvent.change(start!, { target: { value: '2026-12-01' } })
    fireEvent.click(screen.getByText('Apply'))
    expect(screen.getByText('No Activity yet')).toBeTruthy()
  })
})

describe('isWithinDateRange', () => {
  it('includes whole start and end days, local time', () => {
    const range = { start: '2026-11-04', end: '2026-11-05' }
    expect(isWithinDateRange('2026-11-04T00:00:00', range)).toBe(true)
    expect(isWithinDateRange('2026-11-05T23:59:59', range)).toBe(true)
    expect(isWithinDateRange('2026-11-03T23:59:59', range)).toBe(false)
    expect(isWithinDateRange('2026-11-06T00:00:00', range)).toBe(false)
    expect(isWithinDateRange('2026-01-01T00:00:00', { start: '', end: '' })).toBe(true)
    expect(isWithinDateRange('2026-11-10T00:00:00', { start: '2026-11-04', end: '' })).toBe(true)
  })
})
