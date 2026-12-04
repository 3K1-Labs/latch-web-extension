import { describe, expect, it } from 'vitest'

import { computePortfolioChange24h } from './tokenPrices'

describe('computePortfolioChange24h', () => {
  it('returns null when no row is priced', () => {
    expect(computePortfolioChange24h([{ code: 'FOO', amount: '5' }], {})).toBeNull()
  })

  it('weights each token change by its current value', () => {
    // XLM: 100 * 0.11 = 11 now, 10 a day ago (+10%). USDC: 10 now and before.
    const res = computePortfolioChange24h(
      [
        { code: 'XLM', amount: '100' },
        { code: 'USDC', amount: '10' },
        { code: 'FOO', amount: '3' },
      ],
      { XLM: { priceUsd: 0.11, change24h: 10 }, USDC: { priceUsd: 1, change24h: 0 } }
    )
    expect(res).toEqual({ changeUsd: '1.00', changePercent: '5.00' })
  })

  it('reports a drop as negative', () => {
    const res = computePortfolioChange24h([{ code: 'xlm', amount: '100' }], {
      XLM: { priceUsd: 1, change24h: -20 },
    })
    expect(res).toEqual({ changeUsd: '-25.00', changePercent: '-20.00' })
  })

  it('is zero for an empty balance', () => {
    expect(
      computePortfolioChange24h([{ code: 'XLM', amount: '0' }], {
        XLM: { priceUsd: 1, change24h: 5 },
      })
    ).toEqual({ changeUsd: '0.00', changePercent: '0.00' })
  })
})
