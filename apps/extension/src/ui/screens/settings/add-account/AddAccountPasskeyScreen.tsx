import { PasskeyStepLayout } from './PasskeyStepLayout'

/** Use Existing Passkey (Figma 1741:14399). */
export function AddAccountPasskeyScreen({
  surface,
  prefetchReady,
  prefetchError,
  actionError,
  busy,
  onAuthenticate,
  onBack,
}: {
  surface: 'popup' | 'sidepanel'
  prefetchReady: boolean
  prefetchError: string | null
  actionError: string | null
  busy: boolean
  onAuthenticate: () => void
  onBack: () => void
}) {
  const errorMessage = actionError ?? prefetchError
  const buttonLabel = busy
    ? 'Authenticating…'
    : prefetchReady || errorMessage
      ? 'Authenticate'
      : 'Preparing…'

  return (
    <PasskeyStepLayout
      surface={surface}
      title="Use Existing Passkey"
      subtitle="Add a Signer using an existing Passkey"
      cardTitle="Passkey Found"
      showCard={prefetchReady}
      errorMessage={errorMessage}
      buttonLabel={buttonLabel}
      buttonDisabled={!prefetchReady || busy}
      onSubmit={onAuthenticate}
      onBack={onBack}
    />
  )
}
