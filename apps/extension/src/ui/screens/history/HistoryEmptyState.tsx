import React from 'react'

import emptyStateMascotUrl from 'url:../../../../assets/history/empty-state-mascot.svg'

/**
 * Empty history (Figma 908:8788): mascot 908:8789, then title and subtitle (908:8800).
 * The mascot is 334px in Figma; it shrinks so the title and subtitle stay above the nav.
 */
export function HistoryEmptyState({
  title = 'No Activity yet',
  subtitle = 'Fund your wallet & get started!',
}: {
  title?: string
  subtitle?: string
}) {
  return (
    <div className="flex h-full w-full flex-col items-center gap-[4.939px]">
      <div className="flex min-h-0 w-full shrink grow-0 basis-[334px] justify-center">
        <img
          src={emptyStateMascotUrl}
          alt=""
          width={334}
          height={334}
          className="block aspect-square h-full max-w-full object-contain mix-blend-luminosity"
          aria-hidden
        />
      </div>
      <div className="flex w-full shrink-0 flex-col items-center gap-2 text-center">
        <h3 className="text-[24px] font-semibold leading-[32px] text-white">{title}</h3>
        <p className="text-[18px] font-medium leading-[26px] text-[#706f6f]">{subtitle}</p>
      </div>
    </div>
  )
}
