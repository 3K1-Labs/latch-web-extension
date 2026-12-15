import { describe, expect, it } from 'vitest'

import { accountLabelFromPasskeyName } from './passkeyLabel'

describe('accountLabelFromPasskeyName', () => {
  it('takes the wallet name from a named passkey', () => {
    expect(accountLabelFromPasskeyName('Savings (Latch 3)')).toBe('Savings')
    expect(accountLabelFromPasskeyName('Savings (Latch 3) · multisig')).toBe('Savings')
  })

  it('keeps the default passkey name when no wallet name was given', () => {
    expect(accountLabelFromPasskeyName('Latch Wallet 2')).toBe('Latch Wallet 2')
  })

  it('ignores empty or non-string values', () => {
    expect(accountLabelFromPasskeyName('  ')).toBeUndefined()
    expect(accountLabelFromPasskeyName(undefined)).toBeUndefined()
    expect(accountLabelFromPasskeyName(42)).toBeUndefined()
  })
})
