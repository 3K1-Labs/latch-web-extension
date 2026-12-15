/**
 * Wallet name from a Latch passkey name (the WebAuthn `user.displayName` the
 * extension and mobile app register with — see `buildPasskeyRegistrationName`
 * in `ui/webauthn/passkeyName.ts`):
 *
 * - `Savings (Latch 3)` → `Savings`
 * - `Savings (Latch 3) · multisig` → `Savings`
 * - `Latch Wallet 3` → `Latch Wallet 3` (no name was given; keep what the passkey picker shows)
 */
export function accountLabelFromPasskeyName(name: unknown): string | undefined {
  if (typeof name !== 'string') return undefined
  let s = name.trim()
  if (!s) return undefined
  const ctx = s.lastIndexOf(' · ')
  if (ctx > 0) s = s.slice(0, ctx).trim()
  const named = /^(.+?)\s*\(Latch \d+\)$/.exec(s)
  const label = (named ? named[1] : s).trim()
  return label ? label.slice(0, 64) : undefined
}
