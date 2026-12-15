import keysIllustrationUrl from 'url:../../../../../assets/onboarding/web/create-passkey/keys-illustration.svg'

import { OnboardingPillButton } from '../../../onboarding/components/OnboardingPillButton'
import { SettingsPageHeader } from '../SettingsPageHeader'

/**
 * Add Account passkey steps (Figma 1741:14399, 1741:14609). The gaps around the card, then the
 * keys, shrink to fit the popup; the pill is pinned to the bottom, as on the other steps.
 * Stays mounted through the WebAuthn ceremony; busy state is inline (see AGENTS.md).
 */
export function PasskeyStepLayout({
  surface,
  title,
  subtitle,
  cardTitle,
  cardText = 'Use your Device Fingerprint or Face recognition',
  showCard,
  errorMessage,
  statusMessage,
  buttonLabel,
  buttonDisabled,
  onSubmit,
  onBack,
}: {
  /** Omit when the page already sits inside the padded wallet shell. */
  surface?: 'popup' | 'sidepanel'
  title: string
  subtitle: string
  cardTitle: string
  cardText?: string
  /** When false the card's height is kept, so nothing jumps when it appears. */
  showCard: boolean
  errorMessage: string | null
  /** Progress shown while a ceremony runs. */
  statusMessage?: string | null
  buttonLabel: string
  buttonDisabled: boolean
  onSubmit: () => void
  /** Omit for a page with nowhere to go back to (the passkey window); hides the header. */
  onBack?: () => void
}) {
  return (
    <div
      className={[
        'flex h-full w-full min-h-0 flex-col overflow-y-auto bg-[#020202]',
        surface ? `px-6 pb-6 ${surface === 'sidepanel' ? 'pt-8' : 'pt-7'}` : '',
      ].join(' ')}
    >
      {onBack ? <SettingsPageHeader onBack={onBack} /> : null}

      <div
        className={`${onBack ? 'mt-9' : 'mt-2'} flex w-full shrink-0 flex-col items-center gap-2 text-center`}
      >
        <h1 className="w-full text-[24px] font-medium leading-8 text-white">{title}</h1>
        <p
          className={[
            'self-stretch text-[18px] font-normal leading-5 tracking-[0.18px] text-[#706f6f]',
            // Reaches into this page's own padding; without it the scroll container would clip.
            surface ? '-mx-4' : '',
          ].join(' ')}
        >
          {subtitle}
        </p>
      </div>

      <div className="mt-10 flex h-[175.999px] min-h-[96px] w-full shrink justify-center">
        <img
          src={keysIllustrationUrl}
          alt=""
          draggable={false}
          className="block h-full w-auto max-w-none animate-onboardingKeysSwing motion-reduce:animate-none"
        />
      </div>

      <div className="max-h-[95px] min-h-4 flex-1" aria-hidden />

      <div className="flex min-h-[82px] w-full shrink-0 flex-col gap-3" aria-live="polite">
        {showCard ? (
          <div className="flex w-full flex-col gap-1.5 rounded-[20px] bg-[#0f0f0f] px-6 py-4">
            <p className="text-[16px] font-medium leading-6 text-white">{cardTitle}</p>
            <p className="text-[14px] font-normal leading-5 tracking-[0.14px] text-[#706f6f]">
              {cardText}
            </p>
          </div>
        ) : null}
        {statusMessage ? (
          <p className="w-full break-words text-center text-[14px] leading-5 text-[#a09f9f]">
            {statusMessage}
          </p>
        ) : null}
        {errorMessage ? (
          <p className="w-full break-words text-center text-[14px] leading-5 text-[#706f6f]">
            {errorMessage}
          </p>
        ) : null}
      </div>

      <div className="min-h-4 flex-1" aria-hidden />

      <OnboardingPillButton className="shrink-0" disabled={buttonDisabled} onClick={onSubmit}>
        {buttonLabel}
      </OnboardingPillButton>
    </div>
  )
}
