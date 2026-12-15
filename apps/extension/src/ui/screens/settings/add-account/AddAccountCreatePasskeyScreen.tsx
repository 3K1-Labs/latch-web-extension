import { PasskeyStepLayout } from './PasskeyStepLayout'

/** Create Passkey (Figma 1741:14609). */
export function AddAccountCreatePasskeyScreen({
  surface,
  prefetchReady,
  prefetchError,
  actionError,
  busy,
  onCreatePasskey,
  onBack,
}: {
  surface: 'popup' | 'sidepanel'
  prefetchReady: boolean
  prefetchError: string | null
  actionError: string | null
  busy: boolean
  onCreatePasskey: () => void
  onBack: () => void
}) {
  const errorMessage = actionError ?? prefetchError
  const buttonLabel = busy
    ? 'Creating passkey…'
    : prefetchReady || errorMessage
      ? 'Create Passkey'
      : 'Preparing…'

  return (
    <PasskeyStepLayout
      surface={surface}
      title="Create Passkey"
      subtitle="Register a New Passkey for this wallet"
      cardTitle="Biometric Security"
      showCard
      errorMessage={errorMessage}
      buttonLabel={buttonLabel}
      buttonDisabled={!prefetchReady || busy}
      onSubmit={onCreatePasskey}
      onBack={onBack}
    />
  )
}
