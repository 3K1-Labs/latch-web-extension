import React, { useMemo, useState } from 'react'

import chevronDownIconUrl from 'url:../../../../assets/address-book/icon-chevron-down.svg'

import { isValidStellarRecipient } from '../../lib/sendAddress'
import { saveToAddressBook } from '../send/useAddressBook'
import {
  SETTINGS_FIELD_CLASS as FIELD_CLASS,
  SETTINGS_FIELD_INPUT_CLASS as INPUT_CLASS,
  SettingsFormField as AddressFormField,
} from './SettingsFormField'
import { SettingsPageHeader } from './SettingsPageHeader'

/**
 * Add address (Figma 914:33303). The design has no save control; "Save Address" is the
 * standard white pill pinned to the bottom, enabled once the label and address are valid.
 */
export function AddAddressScreen({
  surface,
  networkLabel,
  onBack,
  onSaved,
}: {
  surface: 'popup' | 'sidepanel'
  networkLabel: string
  onBack: () => void
  onSaved: () => void
}) {
  const [label, setLabel] = useState('')
  const [address, setAddress] = useState('')
  const [saving, setSaving] = useState(false)

  const canSave = useMemo(
    () => label.trim().length > 0 && isValidStellarRecipient(address) && !saving,
    [address, label, saving]
  )

  const handleSave = async () => {
    if (!canSave) return
    setSaving(true)
    try {
      await saveToAddressBook({ name: label.trim(), address: address.trim() })
      onSaved()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className={[
        'flex h-full w-full min-h-0 flex-col bg-[#020202] px-6 pb-6',
        surface === 'sidepanel' ? 'pt-8' : 'pt-7',
      ].join(' ')}
    >
      <SettingsPageHeader title="Address Book" onBack={onBack} />

      <form
        className="mt-10 flex min-h-0 flex-1 flex-col"
        onSubmit={(e) => {
          e.preventDefault()
          void handleSave()
        }}
      >
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto">
          <AddressFormField label="Network">
            <div className={FIELD_CLASS}>
              <span className="min-w-0 flex-1 truncate text-[16px] font-normal leading-6 text-white">
                {networkLabel}
              </span>
              <img src={chevronDownIconUrl} alt="" className="block size-6 shrink-0" aria-hidden />
            </div>
          </AddressFormField>

          <AddressFormField label="Label" htmlFor="address-book-label">
            <div className={FIELD_CLASS}>
              <input
                id="address-book-label"
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Label your address"
                maxLength={32}
                className={INPUT_CLASS}
              />
            </div>
          </AddressFormField>

          <AddressFormField label="Wallet Address" htmlFor="address-book-address">
            <div className={FIELD_CLASS}>
              <input
                id="address-book-address"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Input an address"
                spellCheck={false}
                autoComplete="off"
                className={INPUT_CLASS}
              />
            </div>
          </AddressFormField>
        </div>

        <button
          type="submit"
          disabled={!canSave}
          className="mt-4 flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-[100px] bg-white px-6 py-3 text-[16px] font-medium leading-6 text-[#111] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save Address'}
        </button>
      </form>
    </div>
  )
}
