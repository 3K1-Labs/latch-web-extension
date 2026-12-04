import keysIllustrationUrl from 'url:../../../assets/onboarding/web/create-passkey/keys-illustration.svg'

import { OnboardingBackButton } from './components/OnboardingBackButton'
import { OnboardingCardLogo } from './components/OnboardingCardLogo'
import { OnboardingPillButton } from './components/OnboardingPillButton'

/**
 * Sign in with an existing passkey. No Figma frame of its own: it reuses the Create Passkey
 * card (1433:16504) layout — 420×648, keys illustration, copy, 98px error slot, pill at 534.
 * Stays mounted through the WebAuthn ceremony; busy state is inline (see AGENTS.md).
 */
export function OnboardingUseExistingPasskeyCard({
  prefetchReady,
  prefetchError,
  actionError,
  busy,
  onAuthenticate,
  onGoBack,
}: {
  prefetchReady: boolean
  prefetchError: string | null
  actionError: string | null
  busy: boolean
  onAuthenticate: () => void
  onGoBack: () => void
}) {
  const errorMessage = actionError ?? prefetchError
  const primaryLabel = !prefetchReady
    ? 'Preparing…'
    : busy
      ? 'Waiting for passkey…'
      : 'Continue with Passkey'

  return (
    <div className="relative h-[648px] w-[420px] overflow-clip rounded-[24px] bg-[#020202]">
      <OnboardingBackButton onClick={onGoBack} disabled={busy} />
      <OnboardingCardLogo />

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
              Use Existing Passkey
            </h1>
            <p className="w-[332px] text-[18px] font-normal leading-[26px] text-[#706f6f]">
              Sign in with the passkey saved on this device to restore your Wallet.
            </p>
          </div>
        </div>

        {/* Same 98px slot as Create Passkey; holds passkey errors when present */}
        <div className="flex h-[98px] w-full items-start justify-center" aria-live="polite">
          {errorMessage ? (
            <p className="text-center text-[14px] leading-5 text-[#706f6f]">{errorMessage}</p>
          ) : null}
        </div>
      </div>

      <OnboardingPillButton
        onClick={onAuthenticate}
        disabled={!prefetchReady || busy}
        className="absolute left-1/2 top-[534px] !w-[372px] -translate-x-1/2"
      >
        {primaryLabel}
      </OnboardingPillButton>
    </div>
  )
}
