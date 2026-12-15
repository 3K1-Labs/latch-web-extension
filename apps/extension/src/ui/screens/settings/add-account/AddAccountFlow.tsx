import { useCallback, useEffect, useRef, useState } from 'react'

import type {
  BackendWebauthnAuthenticationFinishResponse,
  BackendWebauthnBeginResponse,
  BackendWebauthnRegistrationFinishRequest,
  BackendWebauthnRegistrationFinishResponse,
  GetAccountsResponse,
  ImportMnemonicAccountRequest,
  ImportMnemonicAccountResponse,
  SetActiveAccountRequest,
  StoredAccount,
} from '@latch/types'

import {
  imageFileToAvatarDataUrl,
  saveAccountCustomization,
} from '../../../lib/accountCustomization'
import { fetchActiveNetwork } from '../../../lib/activeNetwork'
import { friendlyError, logLatchError, sendToBackground } from '../../../lib/backgroundClient'
import { useSeedPhraseWords } from '../../import-seed/useSeedPhraseWords'
import {
  assertBeginOptionsRpIdMatchesCanonicalDomain,
  assertRegistrationCeremonyForFinish,
  enrichWebauthnRpIdHashErrorMessage,
  prepareDiscoverableAuthenticationOptions,
  prepareRegistrationOptionsForCreate,
} from '../../../webauthn/passkey'
import { reservePasskeyName } from '../../../webauthn/passkeyName'
import { runWebauthnCredential } from '../../../webauthn/runWebauthnCredential'
import { AddAccountChooseMethodScreen, type AddAccountMethod } from './AddAccountChooseMethodScreen'
import { AddAccountCreatePasskeyScreen } from './AddAccountCreatePasskeyScreen'
import { AddAccountCreateScreen } from './AddAccountCreateScreen'
import { AddAccountPasskeyScreen } from './AddAccountPasskeyScreen'
import { AddAccountRecoveryPhraseScreen } from './AddAccountRecoveryPhraseScreen'
import { AddAccountFailureScreen } from './AddAccountFailureScreen'
import { AddAccountSuccessScreen, type CreatedAccountTx } from './AddAccountSuccessScreen'

type AddAccountStep =
  | 'chooseMethod'
  | 'passkey'
  | 'createPasskey'
  | 'recoveryPhrase'
  | 'createAccount'
  | 'success'
  | 'failure'

type PendingPasskey = { kind: 'authentication'; optionsJSON: unknown; assertion: unknown }

type PendingRecovery = {
  mnemonic: string
}

const CREATE_MIN_MS = 1200

async function bestEffort(run: () => Promise<void>): Promise<void> {
  try {
    await run()
  } catch (e) {
    logLatchError('add-account:finalize', e)
  }
}

export function AddAccountFlow({
  surface,
  onBack,
  onComplete,
  onGoHome,
  onAccountsChanged,
}: {
  surface: 'popup' | 'sidepanel'
  onBack: () => void
  onComplete: () => void
  /** Leaves the flow for Home (result screens). */
  onGoHome: () => void
  onAccountsChanged: () => void
}) {
  const [step, setStep] = useState<AddAccountStep>('chooseMethod')
  const [selectedMethod, setSelectedMethod] = useState<AddAccountMethod | null>(null)
  const [accountName, setAccountName] = useState('')
  /** Picture picked on the name step; saved to the account once it exists. */
  const [avatarDataUrl, setAvatarDataUrl] = useState<string | undefined>(undefined)
  const [creating, setCreating] = useState(false)
  const [failureDetail, setFailureDetail] = useState<string | null>(null)
  const [createdTx, setCreatedTx] = useState<CreatedAccountTx | null>(null)

  const [passkeyPrefetchReady, setPasskeyPrefetchReady] = useState(false)
  const [passkeyPrefetchError, setPasskeyPrefetchError] = useState<string | null>(null)
  const [passkeyActionError, setPasskeyActionError] = useState<string | null>(null)
  const [passkeyBusy, setPasskeyBusy] = useState(false)
  const [passkeyPrefetchNonce, setPasskeyPrefetchNonce] = useState(0)
  const passkeyPrefetchRef = useRef<
    | {
        kind: 'registration'
        optionsJSON: unknown
        displayName: string
        seq: number
        commitSeq: () => Promise<void>
      }
    | { kind: 'authentication'; optionsJSON: unknown }
    | null
  >(null)

  const pendingPasskeyRef = useRef<PendingPasskey | null>(null)
  const pendingRecoveryRef = useRef<PendingRecovery | null>(null)

  // The passkey prefetch needs the name the user typed on the previous step, but
  // must not re-run (and re-peek the passkey counter) on every keystroke.
  const accountNameRef = useRef(accountName)
  accountNameRef.current = accountName
  const avatarDataUrlRef = useRef(avatarDataUrl)
  avatarDataUrlRef.current = avatarDataUrl

  const seedWords = useSeedPhraseWords()

  useEffect(() => {
    if (step !== 'passkey' && step !== 'createPasskey') {
      setPasskeyPrefetchReady(false)
      setPasskeyPrefetchError(null)
      setPasskeyActionError(null)
      setPasskeyBusy(false)
      passkeyPrefetchRef.current = null
      return
    }

    let cancelled = false
    setPasskeyPrefetchReady(false)
    setPasskeyPrefetchError(null)
    passkeyPrefetchRef.current = null

    void (async () => {
      try {
        if (step === 'createPasskey') {
          const accountsRes = await sendToBackground<undefined, GetAccountsResponse>({
            type: 'GET_ACCOUNTS',
            payload: undefined,
          })
          if (cancelled) return
          if (!accountsRes.ok) throw new Error(friendlyError(accountsRes.error))

          const reserved = await reservePasskeyName({
            accountLabel: accountNameRef.current,
            fallbackAccounts: accountsRes.data?.accounts ?? [],
          })
          if (cancelled) return
          const displayName = reserved.displayName
          const begin = await sendToBackground<
            { displayName?: string },
            BackendWebauthnBeginResponse
          >({
            type: 'PASSKEY_REG_BEGIN',
            payload: { displayName },
          })
          if (cancelled) return
          if (!begin.ok) throw new Error(friendlyError(begin.error))

          const optionsJSON = prepareRegistrationOptionsForCreate(begin.data?.options, displayName)
          assertBeginOptionsRpIdMatchesCanonicalDomain(optionsJSON)
          passkeyPrefetchRef.current = {
            kind: 'registration',
            optionsJSON,
            displayName,
            seq: reserved.seq,
            commitSeq: reserved.commit,
          }
        } else {
          const begin = await sendToBackground<undefined, BackendWebauthnBeginResponse>({
            type: 'PASSKEY_AUTH_BEGIN',
            payload: undefined,
          })
          if (cancelled) return
          if (!begin.ok) throw new Error(friendlyError(begin.error))

          const optionsJSON = prepareDiscoverableAuthenticationOptions(begin.data?.options)
          assertBeginOptionsRpIdMatchesCanonicalDomain(optionsJSON)
          passkeyPrefetchRef.current = { kind: 'authentication', optionsJSON }
        }
        if (!cancelled) setPasskeyPrefetchReady(true)
      } catch (e) {
        if (!cancelled) {
          setPasskeyPrefetchError(e instanceof Error ? e.message : String(e))
          passkeyPrefetchRef.current = null
        }
      }
    })()

    return () => {
      cancelled = true
    }
  }, [step, passkeyPrefetchNonce])

  /**
   * Label the new account, make it active, and land on success. Shared by the
   * create-passkey path (which finalizes right after the ceremony, since the
   * name was collected before it) and the existing-passkey / recovery-phrase
   * paths (which finalize from the create screen and keep its minimum spinner).
   */
  const finalizeAccount = useCallback(
    async (
      account: StoredAccount | undefined,
      opts?: { txHash?: string; minDurationFrom?: number }
    ) => {
      const label = accountNameRef.current.trim()
      // The account already exists here, so a failed follow-up (name, picture, link) must
      // not report it as "not created" — Try Again would make a second one.
      if (account?.id) {
        await bestEffort(async () => {
          await sendToBackground<{ accountId: string; label?: string }, undefined>({
            type: 'RENAME_ACCOUNT',
            payload: { accountId: account.id, label },
          })
        })
        await bestEffort(async () => {
          await sendToBackground<SetActiveAccountRequest, undefined>({
            type: 'SET_ACTIVE_ACCOUNT',
            payload: { accountId: account.id },
          })
        })
        const avatar = avatarDataUrlRef.current
        if (avatar) {
          await bestEffort(async () => {
            await saveAccountCustomization(account.id, { avatarDataUrl: avatar })
          })
        }
      }
      const hash = opts?.txHash
      if (hash) {
        await bestEffort(async () => {
          setCreatedTx({ hash, network: (await fetchActiveNetwork()).network })
        })
      }

      if (opts?.minDurationFrom !== undefined) {
        const elapsed = Date.now() - opts.minDurationFrom
        if (elapsed < CREATE_MIN_MS) {
          await new Promise((resolve) => setTimeout(resolve, CREATE_MIN_MS - elapsed))
        }
      }

      onAccountsChanged()
      setStep('success')
    },
    [onAccountsChanged]
  )

  const showFailure = useCallback((e: unknown) => {
    setFailureDetail(e instanceof Error ? e.message : String(e))
    setStep('failure')
  }, [])

  const runPasskeyAuthentication = useCallback(
    async (optionsJSON: unknown) => {
      assertBeginOptionsRpIdMatchesCanonicalDomain(optionsJSON)
      return await runWebauthnCredential(surface, 'authentication', optionsJSON, {
        discoverable: true,
      })
    },
    [surface]
  )

  const runPasskeyRegistration = useCallback(
    async (optionsJSON: unknown) => {
      assertBeginOptionsRpIdMatchesCanonicalDomain(optionsJSON)
      return await runWebauthnCredential(surface, 'registration', optionsJSON)
    },
    [surface]
  )

  const handleAuthenticatePasskey = useCallback(() => {
    setPasskeyActionError(null)
    setPasskeyBusy(true)
    void (async () => {
      try {
        const pre = passkeyPrefetchRef.current
        if (!pre || pre.kind !== 'authentication') {
          throw new Error(
            passkeyPrefetchError ??
              (passkeyPrefetchReady
                ? 'Passkey session is stale. Go back and try again.'
                : 'Still preparing passkey…')
          )
        }

        const optionsJSON = pre.optionsJSON
        const assertion = await runPasskeyAuthentication(optionsJSON)
        pendingPasskeyRef.current = { kind: 'authentication', optionsJSON, assertion }
        pendingRecoveryRef.current = null
        setStep('createAccount')
      } catch (e) {
        setPasskeyPrefetchNonce((n) => n + 1)
        setPasskeyActionError(e instanceof Error ? e.message : String(e))
      } finally {
        setPasskeyBusy(false)
      }
    })()
  }, [passkeyPrefetchError, passkeyPrefetchReady, runPasskeyAuthentication, surface])

  const handleCreatePasskey = useCallback(() => {
    setPasskeyActionError(null)
    setPasskeyBusy(true)
    void (async () => {
      let ceremonyDone = false
      try {
        const pre = passkeyPrefetchRef.current
        if (!pre || pre.kind !== 'registration') {
          throw new Error(
            passkeyPrefetchError ??
              (passkeyPrefetchReady
                ? 'Passkey session is stale. Go back and try again.'
                : 'Still preparing passkey…')
          )
        }

        const optionsJSON = pre.optionsJSON
        const registration = await runPasskeyRegistration(optionsJSON)
        assertRegistrationCeremonyForFinish(registration)
        ceremonyDone = true

        const finish = await sendToBackground<
          BackendWebauthnRegistrationFinishRequest,
          BackendWebauthnRegistrationFinishResponse & { account: StoredAccount }
        >({
          type: 'PASSKEY_REG_FINISH',
          payload: { response: registration, displayName: pre.displayName, seq: pre.seq },
        })
        if (!finish.ok) {
          const errMsg = friendlyError(finish.error)
          throw new Error(
            await enrichWebauthnRpIdHashErrorMessage(errMsg, {
              optionsJSON,
              credentialResponse: registration,
            })
          )
        }

        // The authenticator now holds a passkey with this number; retire it only
        // now, so an abandoned or failed ceremony does not burn one.
        await bestEffort(pre.commitSeq)

        pendingPasskeyRef.current = null
        pendingRecoveryRef.current = null
        await finalizeAccount(finish.data!.account, { txHash: finish.data!.txHash })
      } catch (e) {
        // A cancelled or failed ceremony stays inline; only a failed creation is a failure.
        if (ceremonyDone) {
          showFailure(e)
          return
        }
        setPasskeyPrefetchNonce((n) => n + 1)
        setPasskeyActionError(e instanceof Error ? e.message : String(e))
      } finally {
        setPasskeyBusy(false)
      }
    })()
  }, [
    finalizeAccount,
    passkeyPrefetchError,
    passkeyPrefetchReady,
    runPasskeyRegistration,
    showFailure,
    surface,
  ])

  const handleImportRecoveryPhrase = useCallback(() => {
    if (!seedWords.isValid) return
    pendingRecoveryRef.current = { mnemonic: seedWords.mnemonic }
    pendingPasskeyRef.current = null
    setStep('createAccount')
  }, [seedWords.isValid, seedWords.mnemonic])

  const finishCreateAccount = useCallback(async () => {
    const label = accountName.trim()
    if (!label) return

    // Creating a new passkey: the name is collected *before* the ceremony so it
    // can become the passkey's label in the credential manager, so this screen
    // only advances. handleCreatePasskey finalizes once the passkey exists.
    if (selectedMethod === 'createPasskey') {
      setStep('createPasskey')
      return
    }

    setFailureDetail(null)
    setCreating(true)
    const started = Date.now()

    try {
      let account: StoredAccount | undefined
      let txHash: string | undefined
      const pending = pendingPasskeyRef.current

      if (pending?.kind === 'authentication') {
        const { assertion, optionsJSON } = pending
        const res = await sendToBackground<
          { response: unknown },
          BackendWebauthnAuthenticationFinishResponse & { account: StoredAccount }
        >({
          type: 'PASSKEY_AUTH_FINISH',
          payload: { response: assertion },
        })
        if (!res.ok) {
          const errMsg = friendlyError(res.error)
          throw new Error(
            await enrichWebauthnRpIdHashErrorMessage(errMsg, {
              optionsJSON,
              credentialResponse: assertion,
            })
          )
        }
        account = res.data!.account
      } else if (pendingRecoveryRef.current) {
        const req: ImportMnemonicAccountRequest = {
          mnemonic: pendingRecoveryRef.current.mnemonic,
          remember: false,
        }
        const res = await sendToBackground<
          ImportMnemonicAccountRequest,
          ImportMnemonicAccountResponse
        >({
          type: 'IMPORT_MNEMONIC_ACCOUNT',
          payload: req,
        })
        if (!res.ok) throw new Error(friendlyError(res.error))
        account = res.data!.account
        txHash = res.data!.txHash
      } else {
        throw new Error('No signer data available. Go back and try again.')
      }

      await finalizeAccount(account, { txHash, minDurationFrom: started })
    } catch (e) {
      showFailure(e)
    } finally {
      setCreating(false)
    }
  }, [accountName, finalizeAccount, selectedMethod, showFailure])

  const handlePickAvatar = useCallback((file: File) => {
    void imageFileToAvatarDataUrl(file)
      .then(setAvatarDataUrl)
      .catch(() => {})
  }, [])

  const handleCreateBack = useCallback(() => {
    if (creating) return
    if (selectedMethod === 'recoveryPhrase') {
      setStep('recoveryPhrase')
      return
    }
    if (selectedMethod === 'createPasskey') {
      // Naming now comes before the ceremony, so back goes to method choice.
      setStep('chooseMethod')
      return
    }
    setStep('passkey')
  }, [creating, selectedMethod])

  const handleContinueFromChoose = useCallback(() => {
    if (selectedMethod === 'passkey') {
      setStep('passkey')
      return
    }
    if (selectedMethod === 'createPasskey') {
      // Name the account first so the passkey can carry that label.
      setStep('createAccount')
      return
    }
    if (selectedMethod === 'recoveryPhrase') {
      setStep('recoveryPhrase')
    }
  }, [selectedMethod])

  const handleBackFromChoose = useCallback(() => {
    onBack()
  }, [onBack])

  const handleBackFromPasskeyOrRecovery = useCallback(() => {
    // A ceremony finishing after leaving would pull the user into the name step.
    if (passkeyBusy) return
    setStep('chooseMethod')
    setSelectedMethod(null)
  }, [passkeyBusy])

  /** Back from the ceremony returns to the name step, keeping the chosen method. */
  const handleBackFromCreatePasskey = useCallback(() => {
    if (passkeyBusy) return
    setPasskeyActionError(null)
    setStep('createAccount')
  }, [passkeyBusy])

  /** An existing-passkey assertion is single-use, so that path must repeat the ceremony. */
  const handleTryAgain = useCallback(() => {
    if (selectedMethod === 'recoveryPhrase') {
      setStep('createAccount')
      void finishCreateAccount()
      return
    }
    setStep(selectedMethod === 'createPasskey' ? 'createPasskey' : 'passkey')
  }, [finishCreateAccount, selectedMethod])

  const handleBackFromFailure = useCallback(() => {
    setStep(selectedMethod === 'passkey' ? 'passkey' : 'createAccount')
  }, [selectedMethod])

  if (step === 'success') {
    return (
      <AddAccountSuccessScreen
        surface={surface}
        accountName={accountName.trim()}
        tx={createdTx}
        onBack={onComplete}
        onBackToHome={onGoHome}
      />
    )
  }

  if (step === 'failure') {
    return (
      <AddAccountFailureScreen
        surface={surface}
        accountName={accountName.trim()}
        errorDetail={failureDetail}
        onBack={handleBackFromFailure}
        onClose={onGoHome}
        onTryAgain={handleTryAgain}
      />
    )
  }

  if (step === 'createAccount') {
    return (
      <AddAccountCreateScreen
        surface={surface}
        accountName={accountName}
        avatarUrl={avatarDataUrl}
        onAccountNameChange={setAccountName}
        onPickAvatar={handlePickAvatar}
        creating={creating}
        onBack={handleCreateBack}
        onCreate={() => void finishCreateAccount()}
      />
    )
  }

  if (step === 'chooseMethod') {
    return (
      <AddAccountChooseMethodScreen
        surface={surface}
        selected={selectedMethod}
        onSelect={setSelectedMethod}
        onContinue={handleContinueFromChoose}
        onBack={handleBackFromChoose}
      />
    )
  }

  if (step === 'passkey') {
    return (
      <AddAccountPasskeyScreen
        surface={surface}
        prefetchReady={passkeyPrefetchReady}
        prefetchError={passkeyPrefetchError}
        actionError={passkeyActionError}
        busy={passkeyBusy}
        onAuthenticate={handleAuthenticatePasskey}
        onBack={handleBackFromPasskeyOrRecovery}
      />
    )
  }

  if (step === 'createPasskey') {
    return (
      <AddAccountCreatePasskeyScreen
        surface={surface}
        prefetchReady={passkeyPrefetchReady}
        prefetchError={passkeyPrefetchError}
        actionError={passkeyActionError}
        busy={passkeyBusy}
        onCreatePasskey={handleCreatePasskey}
        onBack={handleBackFromCreatePasskey}
      />
    )
  }

  return (
    <AddAccountRecoveryPhraseScreen
      surface={surface}
      words={seedWords.words}
      onWordChange={seedWords.setWordAt}
      onPasteWords={seedWords.fillFromPaste}
      isValidPhrase={seedWords.isValid}
      onImportWallet={handleImportRecoveryPhrase}
      onBack={handleBackFromPasskeyOrRecovery}
    />
  )
}
