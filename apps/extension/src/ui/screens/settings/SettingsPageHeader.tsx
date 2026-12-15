import React from 'react'

import backIconUrl from 'url:../../../../assets/settings/icon-back.svg'

/** Settings header (Figma 914:37915): 40px round back button, centered 18px title. */
export function SettingsPageHeader({
  title,
  onBack,
  rightAction,
}: {
  /** Omit when the page shows its own heading below the header. */
  title?: string
  onBack: () => void
  /** Optional 40px control pinned to the right edge (e.g. My Accounts "+"). */
  rightAction?: React.ReactNode
}) {
  return (
    <div className="relative flex h-10 w-full shrink-0 items-center justify-between">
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
      {title ? (
        <h1 className="pointer-events-none absolute left-1/2 top-[7px] -translate-x-1/2 whitespace-nowrap text-center text-[18px] font-medium leading-[26px] text-white">
          {title}
        </h1>
      ) : null}
      {rightAction}
    </div>
  )
}
