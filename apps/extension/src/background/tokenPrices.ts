function formatUsdFloor(n: number): string {
  const floored = Math.floor(n * 100) / 100
  return floored.toFixed(2)
}

export function computeBalanceUsd(
  amount: string,
  priceUsd: number | null | undefined
): string | null {
  if (priceUsd == null) return null
  const n = parseFloat(amount)
  if (!Number.isFinite(n)) return null
  return formatUsdFloor(n * priceUsd)
}

export function computeTotalBalanceUsd(
  rows: { amount: string; code: string }[],
  pricesByCodeUpper: Record<string, number | undefined>
): string | null {
  let sum = 0
  let any = false
  for (const row of rows) {
    const priceUsd = pricesByCodeUpper[row.code.toUpperCase()]
    if (priceUsd == null) continue
    const n = parseFloat(row.amount)
    if (!Number.isFinite(n)) continue
    sum += n * priceUsd
    any = true
  }
  return any ? formatUsdFloor(sum) : null
}

/**
 * Portfolio value change over 24h from each priced token's `change24h` (percent).
 * Previous value per token = value / (1 + change24h / 100). Unpriced rows are skipped.
 */
export function computePortfolioChange24h(
  rows: { amount: string; code: string }[],
  pricesByCodeUpper: Record<string, { priceUsd: number; change24h: number } | undefined>
): { changeUsd: string; changePercent: string } | null {
  let now = 0
  let prev = 0
  let any = false
  for (const row of rows) {
    const price = pricesByCodeUpper[row.code.toUpperCase()]
    if (!price) continue
    const n = parseFloat(row.amount)
    if (!Number.isFinite(n)) continue
    const factor = 1 + (Number.isFinite(price.change24h) ? price.change24h : 0) / 100
    if (factor <= 0) continue
    const value = n * price.priceUsd
    now += value
    prev += value / factor
    any = true
  }
  if (!any) return null
  const changeUsd = now - prev
  const changePercent = prev > 0 ? (changeUsd / prev) * 100 : 0
  return { changeUsd: changeUsd.toFixed(2), changePercent: changePercent.toFixed(2) }
}

export function formatUsdDisplay(usd: string | null): string {
  if (usd == null) return '—'
  return `$${usd}`
}
