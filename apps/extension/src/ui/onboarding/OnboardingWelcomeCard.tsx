import { OnboardingCardLogo } from './components/OnboardingCardLogo'
import { OnboardingPillButton } from './components/OnboardingPillButton'
import { OnboardingWelcomeIllustration } from './components/OnboardingWelcomeIllustration'

/** Figma `iPhone 16 & 17 Pro Max - 1` (1433:16377) — 420×743 welcome card. */
export function OnboardingWelcomeCard({
  onCreateWallet,
  onImportWallet,
}: {
  onCreateWallet: () => void
  onImportWallet: () => void
}) {
  return (
    <div className="relative h-[743px] w-[420px] overflow-clip rounded-[24px] bg-[#020202]">
      <OnboardingCardLogo />

      <OnboardingWelcomeIllustration className="absolute left-[calc(50%-0.08px)] top-[135px] -translate-x-1/2" />

      {/* 1433:16421 */}
      <div className="absolute left-1/2 top-[464px] flex w-[372px] -translate-x-1/2 flex-col gap-12">
        <div className="flex w-full flex-col items-center gap-3 text-center">
          <h1 className="w-[284px] text-[24px] font-semibold leading-[29px] text-white">
            Create An Account
          </h1>
          <p className="w-[298px] text-[18px] font-normal leading-[22px] text-[#706f6f]">
            To get started, create a new wallet or import an existing one.
          </p>
        </div>

        <div className="flex w-full flex-col gap-[10px]">
          <OnboardingPillButton onClick={onCreateWallet}>Create Wallet</OnboardingPillButton>
          <OnboardingPillButton variant="text" onClick={onImportWallet}>
            I Already have a Wallet
          </OnboardingPillButton>
        </div>
      </div>
    </div>
  )
}
