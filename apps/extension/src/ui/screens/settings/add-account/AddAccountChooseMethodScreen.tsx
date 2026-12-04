import { Fingerprint, KeyRound, ScrollText, type LucideIcon } from 'lucide-react'

import { OnboardingPillButton } from '../../../onboarding/components/OnboardingPillButton'
import { SettingsPageHeader } from '../SettingsPageHeader'
import { AddAccountMethodRow } from './AddAccountMethodRow'

export type AddAccountMethod = 'passkey' | 'createPasskey' | 'recoveryPhrase'

const OPTIONS: {
  method: AddAccountMethod
  icon: LucideIcon
  title: string
  description: string
}[] = [
  {
    method: 'passkey',
    icon: KeyRound,
    title: 'Existing passkey',
    description: 'Log in with a passkey you already use',
  },
  {
    method: 'createPasskey',
    icon: Fingerprint,
    title: 'Create passkey',
    description: 'Register a new passkey account',
  },
  {
    method: 'recoveryPhrase',
    icon: ScrollText,
    title: 'Recovery phrase',
    description: 'Add a seed based account',
  },
]

/**
 * Add Account method picker. No Figma frame of its own: settings page header, Add Funds
 * helper copy (912:30790), option tiles, and the standard white pill pinned to the bottom.
 */
export function AddAccountChooseMethodScreen({
  surface,
  selected,
  onSelect,
  onContinue,
  onBack,
}: {
  surface: 'popup' | 'sidepanel'
  selected: AddAccountMethod | null
  onSelect: (method: AddAccountMethod) => void
  onContinue: () => void
  onBack: () => void
}) {
  return (
    <div
      className={[
        'flex h-full w-full min-h-0 flex-col overflow-y-auto bg-[#020202] px-6 pb-6',
        surface === 'sidepanel' ? 'pt-8' : 'pt-7',
      ].join(' ')}
    >
      <SettingsPageHeader title="Add Account" onBack={onBack} />

      <p className="mt-[30px] text-[14px] font-normal leading-[22px] text-[#a09f9f]">
        Choose how you want to add another signer
      </p>

      <div
        role="radiogroup"
        aria-label="Add account method"
        className="mt-[30px] flex w-full flex-col gap-3"
      >
        {OPTIONS.map((option) => (
          <AddAccountMethodRow
            key={option.method}
            icon={option.icon}
            title={option.title}
            description={option.description}
            selected={selected === option.method}
            onSelect={() => onSelect(option.method)}
          />
        ))}
      </div>

      <div className="mt-auto w-full shrink-0 pt-6">
        <OnboardingPillButton disabled={selected === null} onClick={onContinue}>
          Continue
        </OnboardingPillButton>
      </div>
    </div>
  )
}
