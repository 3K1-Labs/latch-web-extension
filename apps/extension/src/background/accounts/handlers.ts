import type {
  BackgroundMessage,
  BackendWebauthnAuthenticationFinishRequest,
  BackendWebauthnRegistrationFinishRequest,
  CreateOrConnectPasskeyRequest,
  DeleteAccountRequest,
  DeleteAccountResponse,
  GetAccountsResponse,
  GetBackendAccountsRequest,
  ImportMnemonicAccountRequest,
  PasskeyConfirmSeqRequest,
  SetActiveAccountRequest,
  SetSetupStateRequest,
  UnlockMnemonicVaultRequest,
} from '@latch/types'

import { ensureSetupStateMatchesAccounts, getSetupState, setSetupState } from '../actionBehavior'
import { BackendError } from '../api/client'
import {
  clearLatchApiSession,
  createOrConnectPasskey,
  ensureDelegatedSmartAccountDeployed,
  getBackendAccounts,
  passkeyAuthenticationBegin,
  passkeyAuthenticationFinish,
  passkeyRegistrationBegin,
  passkeyRegistrationFinish,
} from '../backend'
import { broadcastActiveAccountChanged } from '../dappProviderEvents'
import type { OkFn } from '../messageResponse'
import {
  clearMnemonicSessionKeyForAccount,
  clearMnemonicSessionKeys,
  getMnemonicKeypair,
  registerMnemonicKeypair,
} from '../mnemonicSession'
import {
  decryptMnemonicFromVault,
  encryptMnemonicForVault,
  loadMnemonicVaultRecord,
  saveMnemonicVaultRecord,
} from '../mnemonicVault'
import { deriveStellarKeypairFromMnemonic } from '../stellarMnemonic'
import {
  confirmPasskeySeq,
  createAccount,
  clearSession,
  deleteAccount,
  getAccounts,
  peekNextPasskeySeq,
  removeRemovedAccountAddress,
  renameAccount,
  setActiveAccount,
} from '../storage'
import { accountLabelFromPasskeyName } from './passkeyLabel'

/** Best-effort. Never awaited by GET_ACCOUNTS. */
function repairDisplacedPasskeyAddressesAfterAccountsRead(): void {
  void (async () => {
    try {
      const { repairDisplacedPasskeySmartAccountAddresses } =
        await import('../api/repairPasskeyAddress')
      const repaired = await repairDisplacedPasskeySmartAccountAddresses()
      if (repaired.repairedCount > 0) {
        const { clearSmartAccountBalancesMemoryCache } = await import('../smartAccountBalances')
        clearSmartAccountBalancesMemoryCache()
      }
    } catch {
      // best-effort repair only
    }
  })()
}

/** Returns true if the message type was handled. */
export async function tryHandleAccountsMessage(
  message: BackgroundMessage,
  sendResponse: (response: unknown) => void,
  ok: OkFn
): Promise<boolean> {
  switch (message.type) {
    case 'GET_SETUP_STATE': {
      await ensureSetupStateMatchesAccounts()
      const data = await getSetupState()
      sendResponse(ok(data))
      return true
    }

    case 'SET_SETUP_STATE': {
      await setSetupState(message.payload as SetSetupStateRequest)
      sendResponse(ok())
      return true
    }

    case 'LOGOUT': {
      clearMnemonicSessionKeys()
      // Wipe local wallets + API sid so the next cold start is a fresh install.
      // On-chain accounts are untouched; users re-add via passkey login / Add existing.
      await clearLatchApiSession()
      await clearSession()
      sendResponse(ok())
      return true
    }

    case 'GET_ACCOUNTS': {
      await ensureSetupStateMatchesAccounts()
      const data = await getAccounts()
      let activeAccountHasMnemonicVault: boolean | undefined
      let activeAccountMnemonicSignerLoaded: boolean | undefined
      if (data.activeAccountId) {
        const active = data.accounts.find((a) => a.id === data.activeAccountId)
        if (active?.mode === 'mnemonic') {
          const rec = await loadMnemonicVaultRecord(active.id)
          activeAccountHasMnemonicVault = Boolean(rec)
          activeAccountMnemonicSignerLoaded = Boolean(getMnemonicKeypair(active.id))
        }
      }
      const payload: GetAccountsResponse = {
        ...data,
        activeAccountHasMnemonicVault,
        activeAccountMnemonicSignerLoaded,
      }
      // Respond before address repair. Repair writes storage and must not keep
      // the shell on Loading... or delay the first balance/history request.
      sendResponse(ok(payload))
      void repairDisplacedPasskeyAddressesAfterAccountsRead()
      return true
    }

    case 'SET_ACTIVE_ACCOUNT': {
      const req = message.payload as SetActiveAccountRequest
      await setActiveAccount(req.accountId)
      // storage.onChanged also broadcasts; await here so dApps update before UI continues
      await broadcastActiveAccountChanged()
      sendResponse(ok())
      return true
    }

    case 'CREATE_OR_CONNECT_PASSKEY': {
      const req = message.payload as CreateOrConnectPasskeyRequest
      const before = await getAccounts()
      const existing = before.accounts.find(
        (a) =>
          a.mode === 'passkey' &&
          ((req.credentialId && a.passkeyCredentialId === req.credentialId) ||
            (req.smartAccountAddress && a.smartAccountAddress === req.smartAccountAddress))
      )
      const data = await createOrConnectPasskey({
        keyDataHex: req.keyDataHex,
        credentialId: req.credentialId,
      })
      const existingAddr = existing?.smartAccountAddress?.trim()
      const hinted = req.smartAccountAddress?.trim()
      const apiAddr = data.smartAccountAddress?.trim() ?? ''
      const keepAddr = existingAddr || hinted
      if (keepAddr && apiAddr && keepAddr !== apiAddr) {
        const { recordPasskeyAddressDisplacement } = await import('../api/repairPasskeyAddress')
        await recordPasskeyAddressDisplacement({
          credentialId: req.credentialId,
          previousAddress: keepAddr,
          factoryAddress: apiAddr,
        })
      }
      // Never persist a different factory prediction over the funded local C-address.
      const smartAccountAddress = keepAddr || apiAddr
      const { account } = await createAccount({
        mode: 'passkey',
        smartAccountAddress,
        passkeyCredentialId: req.credentialId,
        passkeyKeyDataHex: req.keyDataHex,
      })
      sendResponse(
        ok({
          ...data,
          smartAccountAddress,
          alreadyDeployed: data.alreadyDeployed || Boolean(keepAddr && keepAddr === apiAddr),
          account,
        })
      )
      return true
    }

    case 'PASSKEY_NEXT_SEQ': {
      const seq = await peekNextPasskeySeq()
      sendResponse(ok({ seq }))
      return true
    }

    case 'PASSKEY_CONFIRM_SEQ': {
      const req = message.payload as PasskeyConfirmSeqRequest
      await confirmPasskeySeq(req.seq)
      sendResponse(ok())
      return true
    }

    case 'PASSKEY_REG_BEGIN': {
      const req = (message.payload as { displayName?: string } | undefined) ?? undefined
      const data = await passkeyRegistrationBegin(req)
      sendResponse(ok(data))
      return true
    }

    case 'PASSKEY_REG_FINISH': {
      const req = message.payload as BackendWebauthnRegistrationFinishRequest
      const data = await passkeyRegistrationFinish(req)
      let keyDataHex = typeof data.keyDataHex === 'string' ? data.keyDataHex.trim() : ''
      let credentialId = data.credentialId
      // Backend should return keyDataHex; fall back to client extraction so send/sign can proceed.
      if (!keyDataHex && req.response) {
        try {
          const { extractRegistrationKeyData } = await import('../../ui/webauthn/passkey')
          const extracted = extractRegistrationKeyData(req.response)
          keyDataHex = extracted.keyDataHex
          if (!credentialId) credentialId = extracted.credentialId
        } catch {
          // keep empty; createAccount will surface missing data on send/setup
        }
      }
      const { account } = await createAccount({
        mode: 'passkey',
        smartAccountAddress: data.smartAccountAddress,
        passkeyCredentialId: credentialId,
        passkeyKeyDataHex: keyDataHex || undefined,
        // Name the wallet after its passkey until the user names it (Add Account renames next).
        fallbackLabel: accountLabelFromPasskeyName(req.displayName),
      })
      sendResponse(ok({ ...data, credentialId, keyDataHex, account }))
      return true
    }

    case 'GET_BACKEND_ACCOUNTS': {
      const req = (message.payload ?? {}) as GetBackendAccountsRequest
      const data = await getBackendAccounts(
        req.credentialId ? { credentialId: req.credentialId } : undefined
      )
      sendResponse(ok(data))
      return true
    }

    case 'PASSKEY_AUTH_BEGIN': {
      const data = await passkeyAuthenticationBegin()
      sendResponse(ok(data))
      return true
    }

    case 'PASSKEY_AUTH_FINISH': {
      const req = message.payload as BackendWebauthnAuthenticationFinishRequest
      const data = await passkeyAuthenticationFinish(req)

      const activeCredentialId = data.activeCredentialId ?? data.accounts?.[0]?.credentialId
      if (!activeCredentialId) {
        throw new BackendError('Passkey login did not return a credential id.', {
          code: 'invalid_response',
        })
      }

      // Persist only the credential that completed the ceremony. `data.accounts` is
      // the session's proved set (often just this passkey) and must not replace
      // the wallets this install already saved.
      // A wallet signed into again keeps its name: the local label, then the name
      // this install remembers for the address, then the passkey's own name from
      // the API's recovery index (LATCH_BACKEND_WEBAUTHN_FINISH_LABEL.md §7).
      const { account, activeAccountId } = await createAccount({
        mode: 'passkey',
        smartAccountAddress: data.smartAccountAddress,
        passkeyCredentialId: activeCredentialId,
        passkeyKeyDataHex: data.keyDataHex,
        fallbackLabel: accountLabelFromPasskeyName(
          data.label ?? data.accounts?.find((a) => a.credentialId === activeCredentialId)?.label
        ),
      })

      await removeRemovedAccountAddress(data.smartAccountAddress)

      const accRes = await getAccounts()
      sendResponse(ok({ ...data, account, accounts: accRes.accounts, activeAccountId }))
      return true
    }

    case 'RENAME_ACCOUNT': {
      const req = message.payload as { accountId: string; label?: string }
      await renameAccount(req)
      sendResponse(ok())
      return true
    }

    case 'DELETE_ACCOUNT': {
      const req = message.payload as DeleteAccountRequest
      const result = await deleteAccount(req.accountId)
      clearMnemonicSessionKeyForAccount(req.accountId)
      if (result.removedLastAccount) {
        // Nothing left to prove who this user is; drop the API session too so a
        // later hydrate cannot re-import the old session user's wallets.
        await clearLatchApiSession()
      }
      await ensureSetupStateMatchesAccounts()
      await broadcastActiveAccountChanged()
      const payload: DeleteAccountResponse = result
      sendResponse(ok(payload))
      return true
    }

    case 'IMPORT_MNEMONIC_ACCOUNT': {
      const req = message.payload as ImportMnemonicAccountRequest
      if (req.remember && (!req.encryptionPassword || req.encryptionPassword.length < 8)) {
        throw new BackendError(
          'Choose an encryption password of at least 8 characters to remember your seed.',
          {
            code: 'invalid_input',
          }
        )
      }
      const { keypair, gAddress } = deriveStellarKeypairFromMnemonic(
        req.mnemonic,
        req.bip39Passphrase
      )
      const data = await ensureDelegatedSmartAccountDeployed(gAddress)
      const { account } = await createAccount({
        mode: 'mnemonic',
        smartAccountAddress: data.smartAccountAddress,
        gAddress,
      })
      registerMnemonicKeypair(account.id, keypair)
      if (req.remember && req.encryptionPassword) {
        const record = await encryptMnemonicForVault({
          accountId: account.id,
          mnemonic: req.mnemonic,
          bip39Passphrase: req.bip39Passphrase ?? '',
          encryptionPassword: req.encryptionPassword,
        })
        await saveMnemonicVaultRecord(record)
      }
      sendResponse(
        ok({
          gAddress,
          smartAccountAddress: data.smartAccountAddress,
          alreadyDeployed: data.alreadyDeployed,
          txHash: data.txHash,
          account,
        })
      )
      return true
    }

    case 'UNLOCK_MNEMONIC_VAULT': {
      const req = message.payload as UnlockMnemonicVaultRequest
      const record = await loadMnemonicVaultRecord(req.accountId)
      if (!record) {
        throw new BackendError('No encrypted seed is stored for this account.', {
          code: 'no_vault',
        })
      }
      const { mnemonic, bip39Passphrase } = await decryptMnemonicFromVault(
        record,
        req.encryptionPassword
      )
      const { keypair, gAddress } = deriveStellarKeypairFromMnemonic(
        mnemonic,
        bip39Passphrase ? bip39Passphrase : undefined
      )
      const { accounts } = await getAccounts()
      const acc = accounts.find((a) => a.id === req.accountId)
      if (!acc || acc.mode !== 'mnemonic' || acc.gAddress !== gAddress) {
        throw new BackendError('Account does not match saved seed.', { code: 'account_mismatch' })
      }
      registerMnemonicKeypair(acc.id, keypair)
      sendResponse(ok())
      return true
    }

    default:
      return false
  }
}
