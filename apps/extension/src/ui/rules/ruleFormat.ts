import { StrKey } from '@stellar/stellar-sdk'

import type { AllowancePeriod, ContextRule, RulePolicy } from '@latch/types'

/** Backend bounds on a session's or allowance's lifetime (RULE_MIN/MAX_DURATION_SEC). */
export const RULE_MIN_DURATION_SECONDS = 600
export const RULE_MAX_DURATION_SECONDS = 2_592_000

export function clampRuleDurationSeconds(seconds: number): number {
  if (!Number.isFinite(seconds)) return RULE_MIN_DURATION_SECONDS
  return Math.min(
    RULE_MAX_DURATION_SECONDS,
    Math.max(RULE_MIN_DURATION_SECONDS, Math.round(seconds))
  )
}

/**
 * An ed25519 public key as 64 lowercase hex characters, from a G-address or 64-hex input.
 * Returns null for anything else (S-secrets, C-addresses, wrong lengths).
 */
export function ed25519PublicKeyHex(input: string): string | null {
  const v = input.trim()
  if (/^(0x)?[0-9a-fA-F]{64}$/.test(v)) return v.replace(/^0x/, '').toLowerCase()
  if (v.startsWith('G') && StrKey.isValidEd25519PublicKey(v)) {
    const bytes = StrKey.decodeEd25519PublicKey(v)
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  }
  return null
}

/** The G-address for a 64-hex ed25519 key, for display. */
export function gAddressFromKeyHex(hex: string): string | null {
  const v = hex.trim().replace(/^0x/, '')
  if (!/^[0-9a-fA-F]{64}$/.test(v)) return null
  const bytes = new Uint8Array(32)
  for (let i = 0; i < 32; i++) bytes[i] = parseInt(v.slice(i * 2, i * 2 + 2), 16)
  try {
    return StrKey.encodeEd25519PublicKey(Buffer.from(bytes))
  } catch {
    return null
  }
}

const LEDGERS_PER_PERIOD: Record<AllowancePeriod, number> = {
  day: 17_280,
  week: 120_960,
  month: 518_400,
}

/** "day" | "week" | "month", or null for any other window. */
export function periodFromLedgers(periodLedgers: number): AllowancePeriod | null {
  for (const [period, ledgers] of Object.entries(LEDGERS_PER_PERIOD)) {
    if (ledgers === periodLedgers) return period as AllowancePeriod
  }
  return null
}

export function periodLabel(periodLedgers: number): string {
  const p = periodFromLedgers(periodLedgers)
  if (p) return `per ${p}`
  return `every ${periodLedgers.toLocaleString('en-US')} ledgers`
}

/**
 * A raw i128 amount (decimal string in the smallest unit) in display units, with BigInt maths:
 * `formatRawAmount("100500000", 7)` → `"10.05"`. Trailing zeros are trimmed.
 */
export function formatRawAmount(raw: string, decimals: number): string {
  const trimmed = raw.trim()
  if (!/^-?\d+$/.test(trimmed)) return raw
  const negative = trimmed.startsWith('-')
  const digits = (negative ? trimmed.slice(1) : trimmed).replace(/^0+(?=\d)/, '')
  const d = Math.max(0, Math.floor(decimals))
  const padded = digits.padStart(d + 1, '0')
  const whole = padded.slice(0, padded.length - d)
  const frac = d > 0 ? padded.slice(padded.length - d).replace(/0+$/, '') : ''
  const wholeGrouped = BigInt(whole).toLocaleString('en-US')
  return `${negative ? '-' : ''}${wholeGrouped}${frac ? `.${frac}` : ''}`
}

/**
 * Validates a display-units limit against the token's decimals. Returns the normalized
 * decimal string to send ("100.5"), or an error message.
 */
export function parseLimitInput(
  input: string,
  decimals: number
): { ok: true; value: string } | { ok: false; error: string } {
  const v = input.trim().replace(/,/g, '')
  if (!v) return { ok: false, error: 'Enter a limit.' }
  if (!/^\d+(\.\d+)?$/.test(v)) return { ok: false, error: 'Enter a number, like 100 or 25.50.' }
  const [whole, frac = ''] = v.split('.')
  if (frac.length > decimals) {
    return { ok: false, error: `This token allows at most ${decimals} decimal places.` }
  }
  const normalizedWhole = whole.replace(/^0+(?=\d)/, '')
  const normalizedFrac = frac.replace(/0+$/, '')
  if (/^0*$/.test(normalizedWhole) && /^0*$/.test(normalizedFrac)) {
    return { ok: false, error: 'The limit must be more than zero.' }
  }
  return {
    ok: true,
    value: normalizedFrac ? `${normalizedWhole}.${normalizedFrac}` : normalizedWhole,
  }
}

/** "~3 days", "~5 hours", "~20 minutes" from now; "expired" when past. */
export function approxTimeLeft(expiresAtIso: string | null, nowMs = Date.now()): string | null {
  if (!expiresAtIso) return null
  const t = Date.parse(expiresAtIso)
  if (!Number.isFinite(t)) return null
  const ms = t - nowMs
  if (ms <= 0) return 'expired'
  const minutes = Math.round(ms / 60_000)
  if (minutes < 60) return `~${Math.max(1, minutes)} minute${minutes === 1 ? '' : 's'}`
  const hours = Math.round(ms / 3_600_000)
  if (hours < 48) return `~${hours} hour${hours === 1 ? '' : 's'}`
  const days = Math.round(ms / 86_400_000)
  return `~${days} day${days === 1 ? '' : 's'}`
}

/** "about 12 Dec 2026, 14:05" from an ISO estimate. */
export function approxDateLabel(expiresAtIso: string | null): string | null {
  if (!expiresAtIso) return null
  const t = Date.parse(expiresAtIso)
  if (!Number.isFinite(t)) return null
  const d = new Date(t)
  return `about ${d.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })}`
}

export function spendingLimitPolicy(rule: ContextRule): RulePolicy | undefined {
  return rule.policies.find((p) => p.kind === 'spending_limit' && p.spendingLimit)
}

export function sessionPolicy(rule: ContextRule): RulePolicy | undefined {
  return rule.policies.find((p) => p.kind === 'session')
}

/** Only sessions and allowances may be extended, revoked or (allowances) edited. */
export function isManageableRule(rule: ContextRule): rule is ContextRule & {
  purpose: 'session' | 'allowance'
} {
  return rule.purpose === 'session' || rule.purpose === 'allowance'
}

export function shortAddress(addr: string | null | undefined, left = 4, right = 4): string {
  const t = (addr ?? '').trim()
  if (!t) return '—'
  if (t.length <= left + right + 1) return t
  return `${t.slice(0, left)}…${t.slice(-right)}`
}

/** Function-name rule the backend enforces for session `allowedFns`. */
export function isValidFnName(name: string): boolean {
  return /^[A-Za-z0-9_]{1,32}$/.test(name)
}
