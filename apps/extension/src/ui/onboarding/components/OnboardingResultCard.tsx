import errorStateUrl from 'url:../../../../assets/onboarding/web/result/error-state.svg'
import successStateUrl from 'url:../../../../assets/onboarding/web/result/success-state.svg'

import { OnboardingBackButton } from './OnboardingBackButton'
import { OnboardingCardLogo } from './OnboardingCardLogo'
import { OnboardingPillButton } from './OnboardingPillButton'

/** Figma success (1433:16552) and error (1525:22505) illustrations. */
const ILLUSTRATIONS = {
  success: { src: successStateUrl, size: 254, className: '' },
  failure: { src: errorStateUrl, size: 284, className: 'mix-blend-luminosity' },
} as const

/**
 * Figma result card (success 1433:16540 / failure 1525:22366) — 420×648:
 * back button, logo, illustration + title + body, white action at top 534px.
 * Every onboarding outcome (create, seed import, passkey sign-in) uses this card.
 */
export function OnboardingResultCard({
  variant,
  title,
  description,
  actionLabel,
  onAction,
  onBack,
}: {
  variant: keyof typeof ILLUSTRATIONS
  title: string
  description: string
  actionLabel: string
  onAction: () => void
  onBack: () => void
}) {
  const illustration = ILLUSTRATIONS[variant]

  return (
    <div className="relative h-[648px] w-[420px] overflow-clip rounded-[24px] bg-[#020202]">
      <OnboardingBackButton onClick={onBack} />
      <OnboardingCardLogo />

      {/* Component 16 — centred without a transform so mix-blend-luminosity can blend with the card fill */}
      <div className="absolute inset-x-0 top-[123px] flex flex-col items-center gap-1">
        <img
          src={illustration.src}
          alt=""
          draggable={false}
          className={['block max-w-none shrink-0', illustration.className].join(' ')}
          style={{ width: illustration.size, height: illustration.size }}
        />
        <div className="flex w-[281px] flex-col items-center gap-[2px] text-center">
          <h1 className="whitespace-nowrap text-[24px] font-medium leading-8 text-white">
            {title}
          </h1>
          <p className="w-[254px] text-[18px] font-normal leading-[26px] text-[#706f6f]">
            {description}
          </p>
        </div>
      </div>

      <OnboardingPillButton
        onClick={onAction}
        className="absolute left-1/2 top-[534px] !w-[372px] -translate-x-1/2"
      >
        {actionLabel}
      </OnboardingPillButton>
    </div>
  )
}
