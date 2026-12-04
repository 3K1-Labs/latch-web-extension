import React from 'react'

import backIconUrl from 'url:../../../../assets/history/icon-back.svg'

/** Back button (Figma 897:31683) + centered title (897:31686; detail page 908:17709). */
export function HistoryHeader({
  onBack,
  title = 'Transaction History',
}: {
  onBack: () => void
  title?: string
}) {
  return (
    <div className="relative flex h-10 w-full items-center">
      <button
        type="button"
        onClick={onBack}
        className="relative size-10 shrink-0 overflow-clip rounded-[40px] border-2 border-solid border-[#1a1a1a] bg-[#1a1a1a] shadow-[-1px_8px_12px_0px_rgba(177,177,177,0.12)]"
        aria-label="Back"
      >
        <img
          src={backIconUrl}
          alt=""
          className="absolute left-1/2 top-1/2 block size-5 -translate-x-1/2 -translate-y-1/2"
          aria-hidden
        />
      </button>
      <h1 className="pointer-events-none absolute left-1/2 top-[7px] -translate-x-1/2 whitespace-nowrap text-center text-[18px] font-medium leading-[26px] text-white">
        {title}
      </h1>
    </div>
  )
}
