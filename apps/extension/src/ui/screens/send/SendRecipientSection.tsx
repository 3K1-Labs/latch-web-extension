import React from 'react'

import { SendRecipientRow, type SendRecipientVm } from './SendRecipientRow'

/** Titled recipient list (Figma 908:19139 "Address Book", 908:19158 "Most Recent"). */
export function SendRecipientSection({
  title,
  recipients,
  onSelect,
}: {
  title: string
  recipients: SendRecipientVm[]
  /** Omit for display-only rows. */
  onSelect?: (recipient: SendRecipientVm) => void
}) {
  if (recipients.length === 0) return null

  return (
    <section className="flex w-full flex-col gap-[18px]">
      <p className="w-full text-[14px] font-normal leading-[22px] tracking-[0.14px] text-[#706f6f]">
        {title}
      </p>
      <div className="flex w-full flex-col gap-[10px]">
        {recipients.map((recipient) => (
          <SendRecipientRow
            key={recipient.id}
            recipient={recipient}
            onSelect={onSelect ? () => onSelect(recipient) : undefined}
          />
        ))}
      </div>
    </section>
  )
}
