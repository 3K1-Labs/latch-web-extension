import { OnboardingResultCard } from './components/OnboardingResultCard'

/** Seed phrase import succeeded — same card as the create-wallet success (1433:16536). */
export function OnboardingImportSuccessCard({
  onBack,
  onGoToDashboard,
}: {
  onBack: () => void
  onGoToDashboard: () => void
}) {
  return (
    <OnboardingResultCard
      variant="success"
      title="Wallet Imported!"
      description="Your wallet has been restored. Start Trading!"
      actionLabel="Go to Dashboard"
      onAction={onGoToDashboard}
      onBack={onBack}
    />
  )
}
