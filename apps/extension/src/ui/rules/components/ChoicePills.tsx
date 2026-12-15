import React from 'react'

/** Two-column pill radio group, same look as the Set Limits duration buttons. */
export function ChoicePills<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: { value: T; label: string }[]
  value: T | null
  onChange: (value: T) => void
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid w-full grid-cols-2 gap-3">
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={[
              'flex h-12 w-full items-center justify-center rounded-[40px] border border-solid bg-[#0f0f0f] px-5 text-[16px] font-medium leading-6',
              selected ? 'border-[#76b101] text-white' : 'border-[#1a1a1a] text-[#706f6f]',
            ].join(' ')}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
