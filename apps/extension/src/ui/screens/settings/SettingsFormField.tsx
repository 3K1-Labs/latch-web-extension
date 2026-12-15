import React from 'react'

/** Pill field shell (Figma 914:33449): 48px, #0f0f0f fill, #1a1a1a border. */
export const SETTINGS_FIELD_CLASS =
  'flex h-12 w-full items-center gap-[10px] overflow-clip rounded-[40px] border border-solid border-[#1a1a1a] bg-[#0f0f0f] px-5 py-3'

/** Text input inside a pill field (Body Text - R, 16/24 white). */
export const SETTINGS_FIELD_INPUT_CLASS =
  'h-6 min-w-0 flex-1 bg-transparent text-[16px] font-normal leading-6 text-white outline-none placeholder:text-[#706f6f]'

/** Grey label above a pill field (Figma 914:33444 "Component 1"). */
export function SettingsFormField({
  label,
  htmlFor,
  children,
}: {
  label: string
  htmlFor?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex w-full flex-col gap-3">
      <label
        htmlFor={htmlFor}
        className="w-full text-[14px] font-medium leading-[22px] text-[#706f6f]"
      >
        {label}
      </label>
      {children}
    </div>
  )
}
