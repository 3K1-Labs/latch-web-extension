import { OnboardingPillButton } from '../../../onboarding/components/OnboardingPillButton'
import { SettingsPageHeader } from '../SettingsPageHeader'
import { RecoveryPhraseGrid } from './RecoveryPhraseGrid'

/**
 * Import Recovery Phrase (Figma 1741:14960, valid phrase 1742:15142). Import Wallet sits at 50%
 * opacity until all 12 words form a valid phrase. The design gaps (36px, 50px) shrink first in
 * the popup, then the word rows.
 */
export function AddAccountRecoveryPhraseScreen({
  surface,
  words,
  onWordChange,
  onPasteWords,
  isValidPhrase,
  onImportWallet,
  onBack,
}: {
  surface: 'popup' | 'sidepanel'
  words: string[]
  onWordChange: (index: number, value: string) => void
  onPasteWords: (text: string, startIndex: number) => void
  isValidPhrase: boolean
  onImportWallet: () => void
  onBack: () => void
}) {
  return (
    <div
      className={[
        'flex h-full w-full min-h-0 flex-col overflow-y-auto bg-[#020202] px-6 pb-6',
        surface === 'sidepanel' ? 'pt-8' : 'pt-7',
      ].join(' ')}
    >
      <SettingsPageHeader onBack={onBack} />

      <div className="h-9 min-h-4 shrink-[999]" aria-hidden />

      <div className="flex w-full shrink-0 flex-col items-center gap-2 text-center">
        <h1 className="w-full text-[24px] font-medium leading-8 text-white">
          Import Recovery Phrase
        </h1>
        <p className="w-[314px] max-w-[calc(100%+32px)] text-[18px] font-normal leading-5 tracking-[0.18px] text-[#706f6f]">
          Enter your 12-word recovery phrase in the correct order
        </p>
      </div>

      <div className="h-[50px] min-h-5 shrink-[999]" aria-hidden />

      <RecoveryPhraseGrid words={words} onWordChange={onWordChange} onPasteWords={onPasteWords} />

      <div className="min-h-4 flex-1" aria-hidden />

      <OnboardingPillButton className="shrink-0" disabled={!isValidPhrase} onClick={onImportWallet}>
        Import Wallet
      </OnboardingPillButton>
    </div>
  )
}
