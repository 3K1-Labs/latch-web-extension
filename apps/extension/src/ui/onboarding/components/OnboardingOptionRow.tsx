/**
 * Figma selectable option tile (844:23627 / selected 844:23793): dark input surface,
 * 1px outline that turns green when selected. Rendered as a radio inside a radiogroup.
 */
export function OnboardingOptionRow({
  title,
  description,
  selected,
  onSelect,
}: {
  title: string
  description: string
  selected: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={[
        'flex w-full items-start rounded-[20px] border bg-[#0f0f0f] p-4 text-left',
        selected ? 'border-[rgba(118,177,1,0.24)]' : 'border-[#1a1a1a]',
      ].join(' ')}
    >
      <span className="flex w-[276px] shrink-0 flex-col items-start gap-[3px]">
        <span className="w-full text-[20px] font-medium leading-7 text-white">{title}</span>
        <span className="w-full text-[14px] font-normal leading-5 text-[#706f6f]">
          {description}
        </span>
      </span>
    </button>
  )
}
