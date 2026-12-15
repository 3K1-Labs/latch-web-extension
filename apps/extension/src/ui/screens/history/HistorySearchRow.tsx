import React from 'react'

import filterIconUrl from 'url:../../../../assets/history/icon-filter.svg'
import searchIconUrl from 'url:../../../../assets/history/icon-search.svg'

/** Search field + filter button (Figma 897:32354). */
export function HistorySearchRow({
  value,
  onChange,
  onFilterClick,
}: {
  value: string
  onChange: (next: string) => void
  onFilterClick?: () => void
}) {
  return (
    <div className="flex w-full shrink-0 items-center gap-2">
      <label className="flex h-12 min-w-0 flex-1 items-center gap-[10px] overflow-clip rounded-[40px] border border-solid border-[#1a1a1a] pl-[19px] pr-4">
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
          placeholder="Search for transactions..."
          aria-label="Search for transactions"
          className="h-[22px] min-w-0 flex-1 bg-transparent text-[14px] font-normal leading-[22px] tracking-[0.14px] text-white outline-none placeholder:text-[#a09f9f]"
        />
      </label>
      <button
        type="button"
        onClick={onFilterClick}
        disabled={!onFilterClick}
        className="relative h-12 w-14 shrink-0 overflow-clip rounded-[40px] border border-solid border-[#1a1a1a] disabled:cursor-default"
        aria-label="Filters"
      >
        <img
          src={filterIconUrl}
          alt=""
          className="absolute left-1/2 top-[11px] block size-6 -translate-x-1/2"
          aria-hidden
        />
      </button>
    </div>
  )
}
