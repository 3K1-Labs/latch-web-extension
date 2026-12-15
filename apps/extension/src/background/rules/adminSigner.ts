import type { AdminSignerBlock, StoredAccount } from '@latch/types'

import { BackendError } from '../api/client'

/** The account can't sign rule changes alone (multisig) or is missing its key data. */
export const ADMIN_SIGNER_UNAVAILABLE = 'admin_signer_unavailable'

/**
 * The owner key that signs a session or allowance change, from the active account.
 * Passkey wallets also name the credential proved in this session (`callerCredentialId`).
 * Multisig wallets use the proposal flow instead: their admin rule needs several signers.
 */
export function adminSignerFor(account: StoredAccount): AdminSignerBlock {
  if (account.mode === 'multisig' || account.multisigThreshold != null) {
    throw new BackendError('Multisig wallets change permissions through proposals, not here.', {
      code: ADMIN_SIGNER_UNAVAILABLE,
    })
  }
  const keyDataHex = account.passkeyKeyDataHex?.trim()
  const credentialId = account.passkeyCredentialId?.trim()
  if (account.mode === 'passkey') {
    if (keyDataHex && credentialId) {
      return { signerType: 'passkey', keyDataHex, callerCredentialId: credentialId }
    }
  } else {
    const gAddress = account.gAddress?.trim()
    if (gAddress) return { signerType: 'delegated', gAddress }
  }
  throw new BackendError(
    'This wallet is missing the key details needed to sign. Sign in with it again.',
    { code: ADMIN_SIGNER_UNAVAILABLE }
  )
}

/** `callerCredentialId` for reads and confirm: only passkey wallets have one. */
export function callerCredentialIdFor(account: StoredAccount): string | undefined {
  if (account.mode !== 'passkey') return undefined
  return account.passkeyCredentialId?.trim() || undefined
}
