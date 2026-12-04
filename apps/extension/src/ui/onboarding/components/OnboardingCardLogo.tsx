import logoIconUrl from 'url:../../../../assets/onboarding/web/welcome/card/logo-icon.svg'
import wordmarkUrl from 'url:../../../../assets/onboarding/web/welcome/card/latch-wordmark.svg'

/** Figma `Logo and Name` (1433:16378) — sits at left 25%+55px, top 40px of a 420px card. */
export function OnboardingCardLogo() {
  return (
    <div className="absolute left-[calc(25%+55px)] top-[40px] flex items-center justify-center gap-2">
      <img
        src={logoIconUrl}
        alt=""
        draggable={false}
        className="block h-[18.613px] w-[34.637px] max-w-none -scale-x-100"
      />
      <img
        src={wordmarkUrl}
        alt="Latch"
        draggable={false}
        className="block h-[18.35px] w-[60.256px] max-w-none"
      />
    </div>
  )
}
