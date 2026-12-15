import keysIllustrationUrl from 'url:../../../assets/onboarding/web/create-passkey/keys-illustration.svg'

import { OnboardingBackButton } from './components/OnboardingBackButton'
import { OnboardingCardLogo } from './components/OnboardingCardLogo'
import { OnboardingPillButton } from './components/OnboardingPillButton'

/**
 * Figma `Desktop - 137` card (1433:16504) — 420×648.
 * Stays mounted through the WebAuthn ceremony; busy state is inline (see AGENTS.md).
 */
export function OnboardingCreatePasskeyCard({
  prefetchReady,
  prefetchError,
  actionError,
  busy,
  onCreatePasskey,
  onGoBack,
}: {
  prefetchReady: boolean
  prefetchError: string | null
  actionError: string | null
  busy: boolean
  onCreatePasskey: () => void
  onGoBack: () => void
}) {
  const errorMessage = actionError ?? prefetchError
  const primaryLabel = !prefetchReady ? 'Preparing…' : busy ? 'Creating passkey…' : 'Create Account'

  return (
    <div className="relative h-[648px] w-[420px] overflow-clip rounded-[24px] bg-[#020202]">
      <OnboardingBackButton onClick={onGoBack} disabled={busy} />
      <OnboardingCardLogo />

      {/* 1433:16515 */}
      <div className="absolute left-1/2 top-[123px] flex w-[372px] -translate-x-1/2 flex-col items-center gap-12">
        <div className="flex w-full flex-col items-center gap-12">
          <img
            src={keysIllustrationUrl}
            alt=""
            draggable={false}
            className="block h-[175.999px] w-[162.425px] max-w-none shrink-0 animate-onboardingKeysSwing motion-reduce:animate-none"
          />
          <div className="flex w-full flex-col items-center gap-1 text-center">
            <h1 className="whitespace-nowrap text-[24px] font-medium leading-8 text-white">
              Create Passkey
            </h1>
            <p className="w-[332px] text-[18px] font-normal leading-[26px] text-[#706f6f]">
              Add Biometric security to make sure only you has access to your Wallet.
            </p>
          </div>
        </div>

        {/* 1458:13012 — 98px slot below the copy; holds passkey errors when present */}
        <div className="flex h-[98px] w-full items-start justify-center" aria-live="polite">
          {errorMessage ? (
            <p className="text-center text-[14px] leading-5 text-[#706f6f]">{errorMessage}</p>
          ) : null}
        </div>
      </div>

      <OnboardingPillButton
        onClick={onCreatePasskey}
        disabled={!prefetchReady || busy}
        className="absolute left-1/2 top-[534px] !w-[372px] -translate-x-1/2"
      >
        {primaryLabel}
      </OnboardingPillButton>
    </div>
  )
}
