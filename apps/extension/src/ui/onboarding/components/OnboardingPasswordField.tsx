import { useId } from 'react'
import lockIconUrl from 'url:../../../../assets/onboarding/web/set-password/icon-lock.svg'

/**
 * Figma password field (849:24841): 14px grey label, 12px gap, 48px pill input on the dark
 * input surface with a 20px lock icon on the right.
 */
export function OnboardingPasswordField({
  label,
  value,
  onChange,
  autoFocus,
  disabled,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  autoFocus?: boolean
  disabled?: boolean
}) {
  const id = useId()
  return (
    <div className="flex w-full flex-col items-start gap-3">
      <label htmlFor={id} className="w-full text-[14px] font-medium leading-[22px] text-[#706f6f]">
        {label}
      </label>
      <div className="flex h-12 w-full items-center gap-[10px] overflow-clip rounded-[40px] border border-[#1a1a1a] bg-[#0f0f0f] px-5">
        <input
          id={id}
          type="password"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Enter Password"
          autoComplete="new-password"
          autoFocus={autoFocus}
          disabled={disabled}
          className="min-w-0 flex-1 bg-transparent text-[16px] font-normal leading-6 text-white outline-none placeholder:text-[#a09f9f]"
        />
        <img
          src={lockIconUrl}
          alt=""
          draggable={false}
          className="block size-5 shrink-0 max-w-none"
        />
      </div>
    </div>
  )
}
