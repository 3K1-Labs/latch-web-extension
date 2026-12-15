import React from 'react'

import searchIconUrl from 'url:../../../../../assets/history/icon-search.svg'

/** Search pill (Figma 911:20972): 48px, input-box fill, 16px search glyph + 14px placeholder. */
export function ExploreSearchField({
  value,
  onChange,
}: {
  value: string
  onChange: (next: string) => void
}) {
  return (
    <label className="flex h-12 w-full shrink-0 items-center gap-[10px] overflow-clip rounded-[40px] bg-[#0f0f0f] pl-5 pr-4">
      <span className="relative size-4 shrink-0 overflow-clip">
        <img
          src={searchIconUrl}
          alt=""
          className="absolute left-[8.34%] top-[8.33%] block h-[90.89%] w-[79.61%]"
          aria-hidden
        />
      </span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search for Trending dApps or assets..."
        aria-label="Search dApps"
        className="h-[22px] min-w-0 flex-1 bg-transparent text-[14px] font-normal leading-[22px] tracking-[0.14px] text-white outline-none placeholder:text-[#706f6f]"
      />
    </label>
  )
}
