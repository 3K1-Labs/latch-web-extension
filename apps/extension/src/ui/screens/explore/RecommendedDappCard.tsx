import React from 'react'

import rowArrowUrl from 'url:../../../../assets/swap/icon-row-arrow.svg'

import type { RecommendedDapp } from './recommendedDapps'

/** Recommended dApp card (Figma 911:21187): 40px round logo, name + description, chevron. */
export function RecommendedDappCard({
  dapp,
  onOpen,
}: {
  dapp: RecommendedDapp
  onOpen: (url: string) => void
}) {
  return (
    <button
      type="button"
      onClick={() => onOpen(dapp.url)}
      className="flex min-h-[78px] w-full items-center gap-[14px] rounded-[16px] border border-solid border-[#1a1a1a] bg-[#0f0f0f] px-5 py-4 text-left"
    >
      <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-[100px] bg-[#252525]">
        {dapp.iconUrl ? (
          <img src={dapp.iconUrl} alt="" className="size-6 object-contain" aria-hidden />
        ) : (
          <span className="text-[16px] font-medium leading-none text-white" aria-hidden>
            {dapp.name.charAt(0).toUpperCase()}
          </span>
        )}
      </span>
      <span className="flex min-w-0 flex-1 items-center gap-[18px]">
        {/* Popup cards are ~60px narrower than Figma's 366px, so long descriptions wrap. */}
        <span className="flex min-w-0 flex-1 flex-col items-start">
          <span className="text-[16px] font-normal leading-[24px] tracking-[0.32px] text-white">
            {dapp.name}
          </span>
          <span className="break-words text-[14px] font-normal leading-[22px] text-[#706f6f]">
            {dapp.description}
          </span>
        </span>
        <img
          src={rowArrowUrl}
          alt=""
          width={12}
          height={24}
          className="block h-6 w-3 shrink-0"
          aria-hidden
        />
      </span>
    </button>
  )
}
