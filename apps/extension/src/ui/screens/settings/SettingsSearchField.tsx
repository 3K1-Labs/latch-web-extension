import React from 'react'

import searchIconUrl from 'url:../../../../assets/settings/icon-search.svg'

/** Settings search pill (Figma 914:38545). Filters the rows below by label. */
export function SettingsSearchField({
  value,
  onChange,
}: {
  value: string
  onChange: (next: string) => void
}) {
  return (
    <label className="flex h-12 w-full shrink-0 items-center gap-[10px] overflow-clip rounded-[40px] bg-[#0f0f0f] pl-[22px] pr-5">
      <img src={searchIconUrl} alt="" className="block size-4 shrink-0" aria-hidden />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search"
        aria-label="Search settings"
        className="h-[22px] min-w-0 flex-1 bg-transparent text-[14px] font-normal leading-[22px] tracking-[0.14px] text-white outline-none placeholder:text-[#706f6f] [&::-webkit-search-cancel-button]:hidden"
      />
    </label>
  )
}
