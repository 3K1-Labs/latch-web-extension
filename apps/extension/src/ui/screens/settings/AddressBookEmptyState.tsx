import React from 'react'

import emptyMascotUrl from 'url:../../../../assets/address-book/empty-mascot.svg'

/**
 * Empty Address Book (Figma 914:33098): greyed mascot, title, hint pointing at the "+".
 * Permissions reuses it with its own copy.
 */
export function AddressBookEmptyState({
  title = 'Empty Address Book',
  subtitle = 'Tap the "Add Icon" to start saving your frequently used addresses.',
}: {
  title?: string
  subtitle?: string
}) {
  return (
    <div className="mt-[58px] flex w-full flex-col items-center gap-[38px]">
      <div className="relative h-[257px] w-[280.558px] shrink-0 mix-blend-luminosity">
        <img
          src={emptyMascotUrl}
          alt=""
          draggable={false}
          className="absolute inset-x-0 top-0 block h-[104.1%] w-full max-w-none"
        />
      </div>
      <div className="flex w-full flex-col items-center gap-[2.469px] text-center">
        <h2 className="text-[24px] font-semibold leading-8 text-white">{title}</h2>
        <p className="w-[331px] max-w-full text-[18px] font-medium leading-[26px] text-[#706f6f]">
          {subtitle}
        </p>
      </div>
    </div>
  )
}
