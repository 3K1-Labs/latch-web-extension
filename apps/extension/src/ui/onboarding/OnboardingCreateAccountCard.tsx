import controlsIconUrl from 'url:../../../assets/onboarding/web/create-account/icon-controls.svg'
import passkeyIconUrl from 'url:../../../assets/onboarding/web/create-account/icon-passkey.svg'
import recoveryIconUrl from 'url:../../../assets/onboarding/web/create-account/icon-recovery.svg'

import { OnboardingCardLogo } from './components/OnboardingCardLogo'
import { OnboardingFeatureRow } from './components/OnboardingFeatureRow'
import { OnboardingPillButton } from './components/OnboardingPillButton'

const FEATURES = [
  {
    iconSrc: passkeyIconUrl,
    title: 'Passkey Authentication',
    description:
      'Create your wallet and approve transactions with your fingerprint, face, or device PIN. No seed phrase to write down or remember.',
  },
  {
    iconSrc: recoveryIconUrl,
    title: 'Account Recovery',
    description:
      'Set up supported backup signers or recovery options so you have another way into your account if you lose access to your primary signer.',
  },
  {
    iconSrc: controlsIconUrl,
    title: 'Programmable Controls',
    description:
      'Set spending limits, define what apps can do, and give permissions an expiry. Your account follows your rules.',
  },
]

/** Figma `Desktop - 135` card (1433:16433) — 420×706. */
export function OnboardingCreateAccountCard({
  onCreateWithPasskey,
}: {
  onCreateWithPasskey: () => void
}) {
  return (
    <div className="relative h-[706px] w-[420px] overflow-clip rounded-[24px] bg-[#020202]">
      <OnboardingCardLogo />

      {/* 1433:16447 */}
      <div className="absolute left-6 top-[141px] flex w-[372px] flex-col gap-3">
        {FEATURES.map((feature) => (
          <OnboardingFeatureRow key={feature.title} {...feature} />
        ))}
      </div>

      <OnboardingPillButton
        onClick={onCreateWithPasskey}
        className="absolute bottom-6 left-6 !w-[372px]"
      >
        Create with Passkey
      </OnboardingPillButton>
    </div>
  )
}
