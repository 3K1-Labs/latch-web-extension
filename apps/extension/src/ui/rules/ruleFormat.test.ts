import { StrKey } from '@stellar/stellar-sdk'
import { describe, expect, it } from 'vitest'

import {
  approxTimeLeft,
  clampRuleDurationSeconds,
  ed25519PublicKeyHex,
  formatRawAmount,
  gAddressFromKeyHex,
  isValidFnName,
  parseLimitInput,
  periodFromLedgers,
  periodLabel,
} from './ruleFormat'

const HEX = '3f'.repeat(32)
const G = StrKey.encodeEd25519PublicKey(Buffer.from(HEX, 'hex'))

describe('ruleFormat', () => {
  it('formats raw i128 strings with decimals and no floats', () => {
    expect(formatRawAmount('100000000', 7)).toBe('10')
    expect(formatRawAmount('100500000', 7)).toBe('10.05')
    expect(formatRawAmount('1', 7)).toBe('0.0000001')
    expect(formatRawAmount('0', 7)).toBe('0')
    expect(formatRawAmount('123456789012345678901234567890', 7)).toBe(
      '12,345,678,901,234,567,890,123.456789'
    )
  })

  it('maps periods from ledgers', () => {
    expect(periodFromLedgers(17280)).toBe('day')
    expect(periodFromLedgers(120960)).toBe('week')
    expect(periodFromLedgers(518400)).toBe('month')
    expect(periodFromLedgers(100)).toBeNull()
    expect(periodLabel(17280)).toBe('per day')
    expect(periodLabel(1000)).toBe('every 1,000 ledgers')
  })

  it('converts G-addresses and hex keys to hex, and rejects other input', () => {
    expect(ed25519PublicKeyHex(G)).toBe(HEX)
    expect(ed25519PublicKeyHex(HEX.toUpperCase())).toBe(HEX)
    expect(ed25519PublicKeyHex(`0x${HEX}`)).toBe(HEX)
    expect(
      ed25519PublicKeyHex('CDBBGLSWWHWK52REY7GK5HWAQGAJJ4GP5O75LOM3F4INN6W4KT6DPBVY')
    ).toBeNull()
    expect(ed25519PublicKeyHex('abc')).toBeNull()
    expect(gAddressFromKeyHex(HEX)).toBe(G)
  })

  it('validates limits against token decimals', () => {
    expect(parseLimitInput('100.50', 7)).toEqual({ ok: true, value: '100.5' })
    expect(parseLimitInput('1,000', 7)).toEqual({ ok: true, value: '1000' })
    expect(parseLimitInput('0.123', 2)).toMatchObject({ ok: false })
    expect(parseLimitInput('0', 7)).toMatchObject({ ok: false })
    expect(parseLimitInput('-1', 7)).toMatchObject({ ok: false })
    expect(parseLimitInput('1e5', 7)).toMatchObject({ ok: false })
  })

  it('clamps durations to 10 minutes … 30 days', () => {
    expect(clampRuleDurationSeconds(60)).toBe(600)
    expect(clampRuleDurationSeconds(99_999_999)).toBe(2_592_000)
    expect(clampRuleDurationSeconds(3600)).toBe(3600)
  })

  it('describes time left approximately', () => {
    const now = Date.parse('2026-12-05T00:00:00Z')
    expect(approxTimeLeft('2026-12-08T00:00:00Z', now)).toBe('~3 days')
    expect(approxTimeLeft('2026-12-05T05:00:00Z', now)).toBe('~5 hours')
    expect(approxTimeLeft('2026-12-04T00:00:00Z', now)).toBe('expired')
    expect(approxTimeLeft(null, now)).toBeNull()
  })

  it('checks function names like the backend', () => {
    expect(isValidFnName('swap_exact_in')).toBe(true)
    expect(isValidFnName('bad-name')).toBe(false)
    expect(isValidFnName('a'.repeat(33))).toBe(false)
  })
})
