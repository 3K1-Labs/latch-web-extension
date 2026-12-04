import React from 'react'

import { truncateMiddle } from '../../lib/sendAddress'

export type SendRecipientVm = {
  id: string
  /** Address book / account label; falls back to the short address when unknown. */
  name: string | null
  address: string
}

function initials(name: string | null, address: string): string {
  const source = name?.trim()
  if (!source) return address.trim().slice(0, 2).toUpperCase()
  const words = source.split(/\s+/).filter(Boolean)
  const letters = words.length >= 2 ? `${words[0][0]}${words[1][0]}` : (words[0]?.slice(0, 2) ?? '')
  return letters.toUpperCase()
}

/** Address book / recent row (Figma 908:19142): initials avatar, name, short address. */
export function SendRecipientRow({
  recipient,
  onSelect,
}: {
  recipient: SendRecipientVm
  /** Omit for a display-only row (Settings → Address Book). */
  onSelect?: () => void
}) {
  const Row = onSelect ? 'button' : 'div'
  return (
    <Row
      {...(onSelect ? { type: 'button' as const, onClick: onSelect } : {})}
      className="flex w-full items-center gap-[14px] rounded-[16px] border border-solid border-[#1a1a1a] bg-[#0f0f0f] px-5 py-4 text-left"
    >
      <span className="flex size-10 shrink-0 items-center justify-center overflow-clip rounded-full bg-[#413f3f]">
        <span className="whitespace-nowrap text-[12px] font-semibold leading-6 tracking-[0.24px] text-white">
          {initials(recipient.name, recipient.address)}
        </span>
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
        <span className="truncate text-[16px] font-normal leading-6 tracking-[0.32px] text-white">
          {recipient.name ?? truncateMiddle(recipient.address, 4, 4)}
        </span>
        <span className="flex h-[15px] items-center">
          <span className="truncate text-[12px] font-normal leading-6 tracking-[0.24px] text-[#706f6f]">
            {truncateMiddle(recipient.address, 8, 4)}
          </span>
        </span>
      </span>
    </Row>
  )
}
