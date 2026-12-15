import { formatWebauthnBrowserError } from './passkey'
import { openPasskeyBridgeAndWait } from './passkeyBridge'
import type { Surface } from '../routing/routes'

export type WebauthnCredentialOptions = {
  /**
   * Login only ("use existing passkey"), where the user picks which wallet to open.
   * Every other authentication must pin the active wallet's credential in
   * `allowCredentials`; the background refuses an unpinned prompt.
   */
  discoverable?: boolean
  /** Wallet name shown in the passkey window. */
  accountLabel?: string
}

/**
 * Always run WebAuthn in `tabs/passkey-bridge` for popup and side panel.
 * Background owns the bridge waiter so action-popup destruction cannot drop the ceremony.
 * Onboarding full-tab flows that call @simplewebauthn/browser directly are unchanged.
 */
export async function runWebauthnCredential(
  _surface: Surface,
  mode: 'registration' | 'authentication',
  optionsJSON: unknown,
  opts?: WebauthnCredentialOptions
): Promise<unknown> {
  try {
    return await openPasskeyBridgeAndWait({
      mode,
      optionsJSON,
      ...(opts?.discoverable ? { discoverable: true } : {}),
      ...(opts?.accountLabel ? { accountLabel: opts.accountLabel } : {}),
    })
  } catch (e) {
    throw new Error(formatWebauthnBrowserError(e))
  }
}
