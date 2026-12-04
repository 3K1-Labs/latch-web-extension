import React from 'react'

import searchIconUrl from 'url:../../../../assets/address-book/icon-search.svg'

/** Address Book search pill (Figma 1567:13665). Filters both lists by name or address. */
export function AddressBookSearchField({
  value,
  onChange,
}: {
  value: string
  onChange: (next: string) => void
}) {
  return (
    <label className="flex h-12 w-full shrink-0 items-center gap-[10px] overflow-clip rounded-[40px] bg-[#0f0f0f] pl-5 pr-5">
      <img src={searchIconUrl} alt="" className="block size-4 shrink-0" aria-hidden />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search for address...."
        aria-label="Search for address"
        className="h-[22px] min-w-0 flex-1 bg-transparent text-[14px] font-normal leading-[22px] tracking-[0.14px] text-white outline-none placeholder:text-[#706f6f] [&::-webkit-search-cancel-button]:hidden"
      />
    </label>
  )
}
