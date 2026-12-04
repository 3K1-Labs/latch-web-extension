import { OnboardingResultCard } from './components/OnboardingResultCard'

/** Existing-passkey sign-in failed — same card as the create-wallet failure (1525:22362). */
export function OnboardingPasskeyAuthFailedCard({
  onBack,
  onRetry,
}: {
  onBack: () => void
  onRetry: () => void
}) {
  return (
    <OnboardingResultCard
      variant="failure"
      title="Sign In Failed"
      description="Sorry, we couldn’t sign you in, please try again."
      actionLabel="Retry"
      onAction={onRetry}
      onBack={onBack}
    />
  )
}
