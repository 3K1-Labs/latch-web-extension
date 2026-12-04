import { LoadingScreen } from '../components/LoadingScreen'
import { OnboardingBackButton } from './components/OnboardingBackButton'
import { OnboardingCardLogo } from './components/OnboardingCardLogo'
import { OnboardingPillButton } from './components/OnboardingPillButton'
import { OnboardingSeedWordGrid } from './components/OnboardingSeedWordGrid'

/**
 * Figma `Import Recovery Phrase` (844:23986, valid phrase 845:24260) — 420×768.
 * Continue sits at 50% opacity until all 12 words form a valid phrase.
 */
export function OnboardingImportRecoveryPhraseCard({
  words,
  onWordChange,
  onPasteWords,
  isValidPhrase,
  verifying,
  onBack,
  onImportWallet,
}: {
  words: string[]
  onWordChange: (index: number, value: string) => void
  onPasteWords: (text: string, startIndex: number) => void
  isValidPhrase: boolean
  verifying: boolean
  onBack: () => void
  onImportWallet: () => void
}) {
  return (
    <div className="relative h-[768px] w-[420px] overflow-clip rounded-[24px] bg-[#020202]">
      <OnboardingBackButton onClick={onBack} disabled={verifying} />
      <OnboardingCardLogo />

      {/* 844:23997 */}
      <div className="absolute left-[calc(50%-0.08px)] top-[135px] flex w-[372px] -translate-x-1/2 flex-col items-center gap-1 text-center">
        <h1 className="whitespace-nowrap text-[24px] font-medium leading-8 text-white">
          Import Recovery Phrase
        </h1>
        <p className="w-[334px] text-[18px] font-normal leading-[26px] text-[#706f6f]">
          Enter your 12-word recovery phrase in the correct order
        </p>
      </div>

      <div className="absolute left-6 top-[255px]">
        <OnboardingSeedWordGrid
          words={words}
          onWordChange={onWordChange}
          onPasteWords={onPasteWords}
        />
      </div>

      <OnboardingPillButton
        onClick={onImportWallet}
        disabled={!isValidPhrase || verifying}
        className="absolute left-6 top-[626px] !w-[372px]"
      >
        Continue
      </OnboardingPillButton>

      {verifying ? <LoadingScreen placement="contained" label="Verifying..." /> : null}
    </div>
  )
}
