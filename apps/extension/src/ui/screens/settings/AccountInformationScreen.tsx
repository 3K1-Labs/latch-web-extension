import React, { useState } from 'react'

import { truncateMiddle } from '../../lib/sendAddress'
import { AvatarPicker } from './account/CustomisationControls'
import { ACCOUNT_NAME_MAX_LENGTH } from './account/AccountNameScreen'
import { CopyAddressChip } from './CopyAddressChip'
import {
  SETTINGS_FIELD_CLASS,
  SETTINGS_FIELD_INPUT_CLASS,
  SettingsFormField,
} from './SettingsFormField'
import { SettingsPageHeader } from './SettingsPageHeader'

/**
 * Account Information, opened from the profile menu's "Profile". No Figma frame of its own:
 * built from the redesigned settings parts — page header, Customisation's avatar picker,
 * Add Address's labelled pill fields, the copy chip, and the white pill button.
 * The picture saves as soon as it is picked; the name saves with "Save Changes".
 */
export function AccountInformationScreen({
  surface,
  accountName,
  accountAddress,
  avatarUrl,
  onPickAvatar,
  onBack,
  onSave,
}: {
  surface: 'popup' | 'sidepanel'
  accountName: string
  accountAddress: string
  avatarUrl?: string
  onPickAvatar: (file: File) => void
  onBack: () => void
  onSave: (walletName: string) => void
}) {
  const [walletName, setWalletName] = useState(accountName)
  const trimmed = walletName.trim()
  const canSave = trimmed.length > 0 && trimmed !== accountName.trim()
  const hasAddress = accountAddress.length > 0 && accountAddress !== '—'

  return (
    <div
      className={[
        'flex h-full w-full min-h-0 flex-col bg-[#020202] px-6 pb-6',
        surface === 'sidepanel' ? 'pt-8' : 'pt-7',
      ].join(' ')}
    >
      <SettingsPageHeader title="Account Information" onBack={onBack} />

      <form
        className="mt-10 flex min-h-0 flex-1 flex-col"
        onSubmit={(e) => {
          e.preventDefault()
          if (canSave) onSave(trimmed)
        }}
      >
        <div className="flex min-h-0 flex-1 flex-col items-center gap-9 overflow-y-auto">
          <AvatarPicker avatarUrl={avatarUrl} onPick={onPickAvatar} />

          <div className="flex w-full flex-col gap-4">
            <SettingsFormField label="Wallet Name" htmlFor="account-information-name">
              <div className={SETTINGS_FIELD_CLASS}>
                <input
                  id="account-information-name"
                  type="text"
                  value={walletName}
                  onChange={(e) => setWalletName(e.target.value)}
                  maxLength={ACCOUNT_NAME_MAX_LENGTH}
                  placeholder="Name your wallet"
                  className={SETTINGS_FIELD_INPUT_CLASS}
                />
              </div>
            </SettingsFormField>

            <SettingsFormField label="Smart Account Address">
              <div className={SETTINGS_FIELD_CLASS} title={hasAddress ? accountAddress : undefined}>
                <span className="min-w-0 flex-1 truncate text-[16px] font-normal leading-6 text-white">
                  {hasAddress ? truncateMiddle(accountAddress, 8, 8) : '—'}
                </span>
                {hasAddress ? <CopyAddressChip address={accountAddress} /> : null}
              </div>
            </SettingsFormField>
          </div>
        </div>

        <button
          type="submit"
          disabled={!canSave}
          className="mt-4 flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-[100px] bg-white px-6 py-3 text-[16px] font-medium leading-6 text-[#111] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Save Changes
        </button>
      </form>
    </div>
  )
}
