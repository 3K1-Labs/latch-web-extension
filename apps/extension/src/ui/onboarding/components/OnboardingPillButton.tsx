import type { ButtonHTMLAttributes, ReactNode } from 'react'

/** Figma `Primary Buttons` (white fill) and its text-only variant — 48px pill, 16px medium. */
export function OnboardingPillButton({
  variant = 'primary',
  className = '',
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'text'
  children: ReactNode
}) {
  return (
    <button
      type="button"
      {...props}
      className={[
        'flex h-12 w-full items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 py-3 text-[16px] font-medium leading-6 disabled:cursor-not-allowed disabled:opacity-50',
        variant === 'primary' ? 'bg-white text-[#111]' : 'text-[#706f6f]',
        className,
      ].join(' ')}
    >
      {children}
    </button>
  )
}
