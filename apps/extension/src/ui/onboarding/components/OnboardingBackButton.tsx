import arrowBackUrl from 'url:../../../../assets/onboarding/web/create-passkey/icon-arrow-back.svg'

/** Figma back button (1433:16532) — 40px round, top-left of the card at (24, 32). */
export function OnboardingBackButton({
  onClick,
  disabled,
}: {
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label="Back"
      className="absolute left-6 top-8 flex size-10 items-center justify-center overflow-clip rounded-[40px] border-2 border-[#1a1a1a] bg-[#1a1a1a] shadow-[-1px_8px_12px_0px_rgba(177,177,177,0.12)] disabled:cursor-not-allowed disabled:opacity-50"
    >
      <img src={arrowBackUrl} alt="" draggable={false} className="block size-5 max-w-none" />
    </button>
  )
}
