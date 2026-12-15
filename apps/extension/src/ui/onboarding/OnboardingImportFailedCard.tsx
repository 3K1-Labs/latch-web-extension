import { OnboardingResultCard } from './components/OnboardingResultCard'

/** Seed phrase import failed — same card as the create-wallet failure (1525:22362). */
export function OnboardingImportFailedCard({
  onBack,
  onRetry,
}: {
  onBack: () => void
  onRetry: () => void
}) {
  return (
    <OnboardingResultCard
      variant="failure"
      title="Wallet Import Failed"
      description="Sorry, we couldn’t import your wallet, please try again."
      actionLabel="Retry"
      onAction={onRetry}
      onBack={onBack}
    />
  )
}
