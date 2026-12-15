import { OnboardingResultCard } from './components/OnboardingResultCard'

/** Signed in with an existing passkey — same card as the create-wallet success (1433:16536). */
export function OnboardingPasskeyAuthSuccessCard({
  onBack,
  onGoToDashboard,
}: {
  onBack: () => void
  onGoToDashboard: () => void
}) {
  return (
    <OnboardingResultCard
      variant="success"
      title="Wallet Restored!"
      description="You’re signed in with your passkey. Start Trading!"
      actionLabel="Go to Dashboard"
      onAction={onGoToDashboard}
      onBack={onBack}
    />
  )
}
