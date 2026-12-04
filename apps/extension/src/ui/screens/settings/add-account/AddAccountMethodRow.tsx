import type { LucideIcon } from 'lucide-react'

/**
 * Selectable method tile. Combines the Add Account sheet's 40px icon disc (Figma 932:26617)
 * with the onboarding option tile's outline, green when selected (844:23627 / 844:23793).
 */
export function AddAccountMethodRow({
  icon: Icon,
  title,
  description,
  selected,
  disabled,
  onSelect,
}: {
  icon: LucideIcon
  title: string
  description: string
  selected: boolean
  disabled?: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onSelect}
      className={[
        'flex w-full shrink-0 items-start gap-4 rounded-[20px] border border-solid bg-[#0f0f0f] p-4 text-left disabled:cursor-not-allowed disabled:opacity-50',
        selected ? 'border-[rgba(118,177,1,0.24)]' : 'border-[#1a1a1a]',
      ].join(' ')}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#1d1d1d]">
        <Icon className="size-6 text-[#76b101]" strokeWidth={2} aria-hidden />
      </span>
      <span className="flex min-w-0 flex-1 flex-col items-start gap-[6px]">
        <span className="w-full text-[16px] font-medium leading-6 text-white">{title}</span>
        <span className="w-full text-[14px] font-normal leading-5 tracking-[0.14px] text-[#706f6f]">
          {description}
        </span>
      </span>
    </button>
  )
}
