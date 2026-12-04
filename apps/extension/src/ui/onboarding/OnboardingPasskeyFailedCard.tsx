import { OnboardingResultCard } from './components/OnboardingResultCard'

/** Figma `Desktop - 143` (1525:22362) — passkey wallet creation failed. */
export function OnboardingPasskeyFailedCard({
  onBack,
  onRetry,
}: {
  onBack: () => void
  onRetry: () => void
}) {
  return (
    <OnboardingResultCard
      variant="failure"
      title="Account Creation Failed"
      description="Sorry, we couldn’t process your request, please try again."
      actionLabel="Retry"
      onAction={onRetry}
      onBack={onBack}
    />
  )
}
