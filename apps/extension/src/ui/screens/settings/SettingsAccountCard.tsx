import React from 'react'

import userAvatarUrl from 'url:../../../../assets/icons/user.png'
import chevronUrl from 'url:../../../../assets/menu/icon-chevron-down.svg'
import { truncateMiddle } from '../../lib/sendAddress'
import { CopyAddressChip } from './CopyAddressChip'

/** Active account card on the settings page (Figma 914:38550). Name/avatar open Account Setting. */
export function SettingsAccountCard({
  name,
  address,
  avatarUrl,
  onOpen,
}: {
  name: string
  address: string
  avatarUrl?: string
  onOpen: () => void
}) {
  const trimmed = address.trim()
  const hasAddress = trimmed.length > 0 && trimmed !== '—'

  return (
    <div className="flex w-full shrink-0 items-start gap-3 rounded-[20px] border border-solid border-[#1a1a1a] bg-[#0f0f0f] px-5 py-[14px]">
      <button
        type="button"
        onClick={onOpen}
        className="size-11 shrink-0 rounded-[100px]"
        aria-label="Account settings"
      >
        <img
          src={avatarUrl ?? userAvatarUrl}
          alt=""
          className="block size-full rounded-[100px] object-cover"
          aria-hidden
        />
      </button>
      <div className="flex min-w-0 max-w-[246px] flex-1 flex-col items-start gap-1">
        <button
          type="button"
          onClick={onOpen}
          className="flex w-full items-center justify-between gap-3 text-left"
        >
          <span className="min-w-0 truncate text-[18px] font-medium leading-[26px] text-white">
            {name}
          </span>
          <img src={chevronUrl} alt="" className="block size-5 shrink-0 -rotate-90" aria-hidden />
        </button>
        {hasAddress ? (
          <div className="flex items-center gap-2">
            <span className="whitespace-nowrap text-[14px] font-normal leading-[22px] text-[#706f6f]">
              {truncateMiddle(trimmed, 4, 4)}
            </span>
            <CopyAddressChip address={trimmed} />
          </div>
        ) : null}
      </div>
    </div>
  )
}
