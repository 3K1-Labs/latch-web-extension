import React, { useMemo } from 'react'

import { isValidStellarRecipient } from '../../lib/sendAddress'
import type { SendRecipientVm } from './SendRecipientRow'
import { SendRecipientAddressField } from './SendRecipientAddressField'
import { SendRecipientSection } from './SendRecipientSection'
import { SendScreenHeader } from './SendScreenHeader'
import { useAddressBook } from './useAddressBook'

/** Recipient Details (Figma 908:18931). */
export function SendSelectRecipientScreen({
  recipientAddress,
  recentRecipients,
  knownNamesByAddress,
  onRecipientChange,
  onBack,
  onContinue,
}: {
  recipientAddress: string
  /** Newest-first addresses this account recently sent to. */
  recentRecipients: string[]
  /** Labels for the user's own wallets, keyed by address. */
  knownNamesByAddress: Record<string, string>
  onRecipientChange: (address: string, name?: string) => void
  onBack: () => void
  onContinue: () => void
}) {
  const { entries } = useAddressBook()
  const valid = useMemo(() => isValidStellarRecipient(recipientAddress), [recipientAddress])

  const addressBook = useMemo<SendRecipientVm[]>(
    () => entries.map((e) => ({ id: e.id, name: e.name, address: e.address })),
    [entries]
  )

  const recent = useMemo<SendRecipientVm[]>(() => {
    const bookNames = new Map(entries.map((e) => [e.address.trim(), e.name]))
    return recentRecipients.map((address) => ({
      id: `recent:${address}`,
      name: bookNames.get(address) ?? knownNamesByAddress[address] ?? null,
      address,
    }))
  }, [entries, recentRecipients, knownNamesByAddress])

  const tryContinue = () => {
    if (valid) onContinue()
  }

  const select = (recipient: SendRecipientVm) => {
    onRecipientChange(recipient.address, recipient.name ?? undefined)
    onContinue()
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col animate-screenIn">
      <SendScreenHeader title="Recipient Details" onBack={onBack} />

      <div className="mt-12">
        <SendRecipientAddressField
          value={recipientAddress}
          onChange={(v) => onRecipientChange(v)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') tryContinue()
          }}
        />
      </div>

      <div className="mt-7 flex min-h-0 flex-1 flex-col gap-[30px] overflow-auto pb-6">
        <SendRecipientSection title="Address Book" recipients={addressBook} onSelect={select} />
        <SendRecipientSection title="Most Recent" recipients={recent} onSelect={select} />
      </div>

      <button
        type="button"
        onClick={tryContinue}
        disabled={!valid}
        className="flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-[100px] bg-white px-6 py-3 text-[16px] font-medium leading-6 text-[#111] disabled:opacity-50"
      >
        Continue
      </button>
    </div>
  )
}
