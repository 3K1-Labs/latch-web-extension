import type {
  BackendWebauthnAuthenticationFinishResponse,
  BackendWebauthnBeginResponse,
  StoredAccount,
} from '@latch/types'

import { sendToBackground } from '../lib/backgroundClient'
import {
  assertBeginOptionsRpIdMatchesCanonicalDomain,
  narrowAuthenticationOptionsToCredential,
  prepareAuthenticationOptionsForGet,
} from '../webauthn/passkey'
import { runWebauthnCredential } from '../webauthn/runWebauthnCredential'
import {
  passkeyLoginMatchesAccount,
  signerErrorMessage,
  WRONG_WALLET_PASSKEY,
} from './signerErrors'

/** Copy shown when the wallet on screen has no local passkey to prove with. */
export const NO_WALLET_PASSKEY =
  'This wallet has no passkey saved on this device. Sign in to it with its passkey first.'

/**
 * Prove the active wallet's passkey in this API session (signers, permissions).
 *
 * The prompt is pinned to the wallet's own credential (`allowCredentials`), so the OS
 * offers that passkey directly instead of listing every Latch passkey. The finish check
 * still requires the login to land on `account.smartAccountAddress`. Throws with
 * user-facing copy on failure.
 */
export async function provePasskeyForAccount(
  surface: 'popup' | 'sidepanel',
  account: Pick<StoredAccount, 'smartAccountAddress' | 'passkeyCredentialId' | 'label'> | undefined
): Promise<void> {
  const smartAccountAddress = account?.smartAccountAddress
  const credentialId = account?.passkeyCredentialId?.trim()
  if (!credentialId) throw new Error(NO_WALLET_PASSKEY)

  const begin = await sendToBackground<undefined, BackendWebauthnBeginResponse>({
    type: 'PASSKEY_AUTH_BEGIN',
    payload: undefined,
  })
  if (!begin.ok) throw new Error(signerErrorMessage(begin.error, 'Could not start passkey.'))

  const optionsJSON = prepareAuthenticationOptionsForGet(
    narrowAuthenticationOptionsToCredential(begin.data?.options, credentialId)
  )
  assertBeginOptionsRpIdMatchesCanonicalDomain(optionsJSON)
  const assertion = await runWebauthnCredential(surface, 'authentication', optionsJSON, {
    accountLabel: account?.label,
  })

  const finish = await sendToBackground<
    { response: unknown },
    BackendWebauthnAuthenticationFinishResponse
  >({
    type: 'PASSKEY_AUTH_FINISH',
    payload: { response: assertion },
  })
  if (!finish.ok) throw new Error(signerErrorMessage(finish.error, 'Could not verify passkey.'))
  if (!passkeyLoginMatchesAccount(finish.data?.smartAccountAddress, smartAccountAddress)) {
    throw new Error(WRONG_WALLET_PASSKEY)
  }
}
