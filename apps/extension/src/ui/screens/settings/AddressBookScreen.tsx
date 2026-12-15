import React, { useMemo, useState } from 'react'

import type { SendRecipientVm } from '../send/SendRecipientRow'
import { SendRecipientSection } from '../send/SendRecipientSection'
import { useAddressBook } from '../send/useAddressBook'
import { AddAddressScreen } from './AddAddressScreen'
import { AddressBookAddButton } from './AddressBookAddButton'
import { AddressBookEmptyState } from './AddressBookEmptyState'
import { AddressBookSearchField } from './AddressBookSearchField'
import { SettingsPageHeader } from './SettingsPageHeader'

type AddressBookView = 'list' | 'add'

function matchesQuery(recipient: SendRecipientVm, query: string): boolean {
  if (!query) return true
  return (
    (recipient.name?.toLowerCase().includes(query) ?? false) ||
    recipient.address.toLowerCase().includes(query)
  )
}

/**
 * Address Book (Figma 914:33479; empty 914:32805): "+" opens the add form (914:33303), search
 * filters saved addresses and recent send recipients. Rows are display-only.
 */
export function AddressBookScreen({
  surface,
  networkLabel,
  recentRecipients,
  knownNamesByAddress,
  onBack,
}: {
  surface: 'popup' | 'sidepanel'
  networkLabel: string
  /** Newest-first addresses this account recently sent to. */
  recentRecipients: string[]
  /** Labels for the user's own wallets, keyed by address. */
  knownNamesByAddress: Record<string, string>
  onBack: () => void
}) {
  const { entries, loaded, reload } = useAddressBook()
  const [view, setView] = useState<AddressBookView>('list')
  const [search, setSearch] = useState('')

  const saved = useMemo<SendRecipientVm[]>(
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

  const query = search.trim().toLowerCase()
  const shownSaved = useMemo(() => saved.filter((r) => matchesQuery(r, query)), [saved, query])
  const shownRecent = useMemo(() => recent.filter((r) => matchesQuery(r, query)), [recent, query])

  if (view === 'add') {
    return (
      <AddAddressScreen
        surface={surface}
        networkLabel={networkLabel}
        onBack={() => setView('list')}
        onSaved={() => {
          void reload().then(() => setView('list'))
        }}
      />
    )
  }

  const isEmpty = loaded && saved.length === 0 && recent.length === 0
  const noMatches = !isEmpty && query.length > 0 && shownSaved.length + shownRecent.length === 0

  return (
    <div
      className={[
        'flex h-full w-full min-h-0 flex-col bg-[#020202] px-6 pb-6',
        surface === 'sidepanel' ? 'pt-8' : 'pt-7',
      ].join(' ')}
    >
      <SettingsPageHeader
        title="Address Book"
        onBack={onBack}
        rightAction={<AddressBookAddButton onClick={() => setView('add')} />}
      />

      {isEmpty ? (
        <AddressBookEmptyState />
      ) : (
        <>
          <div className="mt-10">
            <AddressBookSearchField value={search} onChange={setSearch} />
          </div>

          <div className="mt-7 flex min-h-0 flex-1 flex-col gap-7 overflow-y-auto">
            <SendRecipientSection title="Address Book" recipients={shownSaved} />
            <SendRecipientSection title="Most Recent" recipients={shownRecent} />
            {noMatches ? (
              <p className="w-full text-center text-[14px] leading-[22px] tracking-[0.14px] text-[#706f6f]">
                No addresses match your search.
              </p>
            ) : null}
          </div>
        </>
      )}
    </div>
  )
}
