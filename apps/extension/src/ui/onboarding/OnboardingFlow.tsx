import { useState } from 'react'

import { OnboardingAnimatedCard } from './OnboardingAnimatedCard'
import { OnboardingCreateAccountCard } from './OnboardingCreateAccountCard'
import { OnboardingCreatePasskeyCard } from './OnboardingCreatePasskeyCard'
import { OnboardingHaveWalletCard, type ImportMethod } from './OnboardingHaveWalletCard'
import { OnboardingImportFailedCard } from './OnboardingImportFailedCard'
import { OnboardingImportRecoveryPhraseCard } from './OnboardingImportRecoveryPhraseCard'
import { OnboardingImportSuccessCard } from './OnboardingImportSuccessCard'
import { OnboardingPasskeyAuthFailedCard } from './OnboardingPasskeyAuthFailedCard'
import { OnboardingPasskeyAuthSuccessCard } from './OnboardingPasskeyAuthSuccessCard'
import { OnboardingPasskeyFailedCard } from './OnboardingPasskeyFailedCard'
import { OnboardingPasskeySuccessCard } from './OnboardingPasskeySuccessCard'
import { OnboardingUseExistingPasskeyCard } from './OnboardingUseExistingPasskeyCard'
import { OnboardingSetPasswordCard } from './OnboardingSetPasswordCard'
import { OnboardingWelcomeCard } from './OnboardingWelcomeCard'
import { openWalletAfterOnboarding } from './openWalletAfterOnboarding'
import { useOnboardingPasskeyAuthentication } from './useOnboardingPasskeyAuthentication'
import { useOnboardingPasskeyRegistration } from './useOnboardingPasskeyRegistration'
import { useOnboardingSeedImport } from './useOnboardingSeedImport'

type OnboardingStep =
  | 'welcome'
  | 'createAccount'
  | 'createPasskey'
  | 'passkeySuccess'
  | 'passkeyFailed'
  | 'haveWallet'
  | 'importRecoveryPhrase'
  | 'setPassword'
  | 'importSuccess'
  | 'importFailed'
  | 'useExistingPasskey'
  | 'passkeyAuthSuccess'
  | 'passkeyAuthFailed'

export function OnboardingFlow() {
  const [step, setStep] = useState<OnboardingStep>('welcome')
  const [importMethod, setImportMethod] = useState<ImportMethod | null>(null)
  const passkey = useOnboardingPasskeyRegistration(step === 'createPasskey')
  const passkeyAuth = useOnboardingPasskeyAuthentication(step === 'useExistingPasskey')
  const seedImport = useOnboardingSeedImport()

  const goWelcome = () => {
    setImportMethod(null)
    seedImport.reset()
    setStep('welcome')
  }

  return (
    <OnboardingAnimatedCard stepKey={step}>
      {step === 'welcome' ? (
        <OnboardingWelcomeCard
          onCreateWallet={() => setStep('createAccount')}
          onImportWallet={() => setStep('haveWallet')}
        />
      ) : null}

      {step === 'createAccount' ? (
        <OnboardingCreateAccountCard onCreateWithPasskey={() => setStep('createPasskey')} />
      ) : null}

      {step === 'createPasskey' ? (
        <OnboardingCreatePasskeyCard
          prefetchReady={passkey.prefetchReady}
          prefetchError={passkey.prefetchError}
          actionError={passkey.actionError}
          busy={passkey.busy}
          onGoBack={() => setStep('createAccount')}
          onCreatePasskey={() => {
            void passkey.createPasskey().then(
              () => setStep('passkeySuccess'),
              () => setStep('passkeyFailed')
            )
          }}
        />
      ) : null}

      {step === 'passkeySuccess' ? (
        <OnboardingPasskeySuccessCard
          // The wallet already exists, so Back can't undo it — it leaves onboarding like the old Close did.
          onBack={() => {
            void openWalletAfterOnboarding()
          }}
          onGoToDashboard={() => {
            void openWalletAfterOnboarding()
          }}
        />
      ) : null}

      {step === 'passkeyFailed' ? (
        <OnboardingPasskeyFailedCard
          onBack={() => setStep('createAccount')}
          onRetry={() => setStep('createPasskey')}
        />
      ) : null}

      {step === 'haveWallet' ? (
        <OnboardingHaveWalletCard
          selected={importMethod}
          onSelect={setImportMethod}
          onBack={goWelcome}
          onContinue={() => {
            if (importMethod === 'seedPhrase') {
              setStep('importRecoveryPhrase')
            } else if (importMethod === 'existingPasskey') {
              setStep('useExistingPasskey')
            }
          }}
        />
      ) : null}

      {step === 'importRecoveryPhrase' ? (
        <OnboardingImportRecoveryPhraseCard
          words={seedImport.words}
          onWordChange={seedImport.setWordAt}
          onPasteWords={seedImport.fillFromPaste}
          isValidPhrase={seedImport.isValidPhrase}
          verifying={seedImport.verifying}
          onBack={() => setStep('haveWallet')}
          onImportWallet={() => {
            void seedImport.verifyPhrase().then((ok) => {
              if (ok) {
                setStep('setPassword')
              } else {
                setStep('importFailed')
              }
            })
          }}
        />
      ) : null}

      {step === 'setPassword' ? (
        <OnboardingSetPasswordCard
          password={seedImport.password}
          onPasswordChange={seedImport.setPassword}
          confirmPassword={seedImport.confirmPassword}
          onConfirmPasswordChange={seedImport.setConfirmPassword}
          busy={seedImport.importing}
          onBack={() => setStep('importRecoveryPhrase')}
          onContinue={() => {
            void seedImport.importWallet().then((ok) => {
              setStep(ok ? 'importSuccess' : 'importFailed')
            })
          }}
        />
      ) : null}

      {step === 'importSuccess' ? (
        <OnboardingImportSuccessCard
          // The wallet is already saved, so Back leaves onboarding like Go to Dashboard.
          onBack={() => {
            void openWalletAfterOnboarding()
          }}
          onGoToDashboard={() => {
            void openWalletAfterOnboarding()
          }}
        />
      ) : null}

      {step === 'importFailed' ? (
        <OnboardingImportFailedCard
          onBack={() => {
            seedImport.reset()
            setStep('haveWallet')
          }}
          onRetry={() => {
            // Keep the 12 words so the user doesn't retype them; only the passwords are cleared.
            seedImport.setPassword('')
            seedImport.setConfirmPassword('')
            setImportMethod('seedPhrase')
            setStep('importRecoveryPhrase')
          }}
        />
      ) : null}

      {step === 'useExistingPasskey' ? (
        <OnboardingUseExistingPasskeyCard
          prefetchReady={passkeyAuth.prefetchReady}
          prefetchError={passkeyAuth.prefetchError}
          actionError={passkeyAuth.actionError}
          busy={passkeyAuth.busy}
          onGoBack={() => setStep('haveWallet')}
          onAuthenticate={() => {
            void passkeyAuth.authenticate().then(
              () => setStep('passkeyAuthSuccess'),
              () => setStep('passkeyAuthFailed')
            )
          }}
        />
      ) : null}

      {step === 'passkeyAuthSuccess' ? (
        <OnboardingPasskeyAuthSuccessCard
          // Signed in already, so Back leaves onboarding like Go to Dashboard.
          onBack={() => {
            void openWalletAfterOnboarding()
          }}
          onGoToDashboard={() => {
            void openWalletAfterOnboarding()
          }}
        />
      ) : null}

      {step === 'passkeyAuthFailed' ? (
        <OnboardingPasskeyAuthFailedCard
          onBack={() => setStep('haveWallet')}
          onRetry={() => setStep('useExistingPasskey')}
        />
      ) : null}
    </OnboardingAnimatedCard>
  )
}
