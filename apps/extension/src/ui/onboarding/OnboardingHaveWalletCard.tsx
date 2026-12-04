import { OnboardingBackButton } from './components/OnboardingBackButton'
import { OnboardingCardLogo } from './components/OnboardingCardLogo'
import { OnboardingOptionRow } from './components/OnboardingOptionRow'
import { OnboardingPillButton } from './components/OnboardingPillButton'

export type ImportMethod = 'seedPhrase' | 'existingPasskey'

const OPTIONS: { method: ImportMethod; title: string; description: string }[] = [
  {
    method: 'seedPhrase',
    title: 'Import with Seed Phrase',
    description: 'Restore your account using your 12-word recovery phrase',
  },
  {
    method: 'existingPasskey',
    title: 'Use Existing Passkey',
    description: 'Restore your account using a passkey you created previously',
  },
]

/** Figma `iPhone 16 & 17 Pro Max - 2` (844:23612, selected 844:23778) — 420×768. */
export function OnboardingHaveWalletCard({
  selected,
  onSelect,
  onBack,
  onContinue,
}: {
  selected: ImportMethod | null
  onSelect: (method: ImportMethod) => void
  onBack: () => void
  onContinue: () => void
}) {
  const canContinue = selected !== null

  return (
    <div className="relative h-[768px] w-[420px] overflow-clip rounded-[24px] bg-[#020202]">
      {/* Same back button as Import Recovery Phrase (844:24114); not in this frame of the design. */}
      <OnboardingBackButton onClick={onBack} />
      <OnboardingCardLogo />

      {/* 844:23623 */}
      <div className="absolute left-[calc(50%-0.08px)] top-[135px] flex w-[372px] -translate-x-1/2 flex-col items-center gap-1 text-center">
        <h1 className="whitespace-nowrap text-[24px] font-medium leading-8 text-white">
          I Have a Wallet
        </h1>
        <p className="w-[334px] text-[18px] font-normal leading-[26px] text-[#706f6f]">
          Import the wallet you already have or connect an existing stellar wallet.
        </p>
      </div>

      {/* 844:23626 */}
      <div
        role="radiogroup"
        aria-label="Import method"
        className="absolute left-6 top-[287px] flex w-[372px] flex-col gap-3"
      >
        {OPTIONS.map((option) => (
          <OnboardingOptionRow
            key={option.method}
            title={option.title}
            description={option.description}
            selected={selected === option.method}
            onSelect={() => onSelect(option.method)}
          />
        ))}
      </div>

      {/* The design shows Continue in the same white style with or without a selection, so it is not dimmed. */}
      <OnboardingPillButton
        aria-disabled={!canContinue}
        onClick={() => {
          if (canContinue) onContinue()
        }}
        className="absolute left-6 top-[626px] !w-[372px]"
      >
        Continue
      </OnboardingPillButton>
    </div>
  )
}
