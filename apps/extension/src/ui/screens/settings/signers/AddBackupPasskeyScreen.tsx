import { PasskeyStepLayout } from '../add-account/PasskeyStepLayout'

/** Backup passkey ceremony. Stays mounted through WebAuthn; busy state is inline. */
export function AddBackupPasskeyScreen({
  prefetchReady,
  prefetchError,
  actionError,
  busy,
  busyLabel,
  needsProof,
  onCreatePasskey,
  onBack,
}: {
  prefetchReady: boolean
  prefetchError: string | null
  actionError: string | null
  busy: boolean
  busyLabel?: string | null
  /** This session has not proved the active wallet's passkey yet. */
  needsProof?: boolean
  onCreatePasskey: () => void
  onBack: () => void
}) {
  const errorMessage = actionError ?? prefetchError
  const canCreate = prefetchReady && !busy
  const primaryLabel = !prefetchReady
    ? 'Preparing…'
    : busy
      ? (busyLabel ?? 'Adding passkey…')
      : needsProof
        ? 'Verify passkey'
        : 'Create Backup Passkey'

  return (
    <PasskeyStepLayout
      title="Create Backup Passkey"
      subtitle="A second passkey that can sign for this same wallet"
      cardTitle={needsProof ? 'Verify this wallet' : 'Two approvals'}
      cardText={
        needsProof
          ? 'Confirm this wallet’s passkey first. Then you can create the backup.'
          : 'First create the new passkey, then approve adding it with your current one.'
      }
      showCard={prefetchReady && !busy}
      statusMessage={busy ? `${busyLabel ?? 'Working…'} Keep this window open.` : null}
      errorMessage={errorMessage}
      buttonLabel={primaryLabel}
      buttonDisabled={!canCreate}
      onSubmit={onCreatePasskey}
      onBack={onBack}
    />
  )
}
