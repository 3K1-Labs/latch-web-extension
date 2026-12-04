import { OnboardingResultCard } from './components/OnboardingResultCard'

/** Figma `Desktop - 138` (1433:16536) — passkey wallet created. */
export function OnboardingPasskeySuccessCard({
  onBack,
  onGoToDashboard,
}: {
  onBack: () => void
  onGoToDashboard: () => void
}) {
  return (
    <OnboardingResultCard
      variant="success"
      title="Account Created!"
      description="Your account has been setup. Start Trading!"
      actionLabel="Go to Dashboard"
      onAction={onGoToDashboard}
      onBack={onBack}
    />
  )
}
