import React from 'react'

import chevronUrl from 'url:../../../../../assets/settings/icon-chevron-grey.svg'
import { SettingsPageHeader } from '../SettingsPageHeader'
import { WalletCard } from './WalletCard'

function AccountSettingRow({
  label,
  value,
  onClick,
}: {
  label: string
  value?: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full shrink-0 items-center justify-between gap-3 py-2 text-left"
    >
      <span className="w-[162px] min-w-0 shrink text-[16px] font-normal leading-6 tracking-[0.32px] text-[#706f6f]">
        {label}
      </span>
      <span className="flex min-w-0 items-center justify-end gap-[10px]">
        {value != null ? (
          <span className="min-w-0 max-w-[112px] truncate text-right text-[16px] font-medium leading-6 tracking-[0.32px] text-white">
            {value}
          </span>
        ) : null}
        <img src={chevronUrl} alt="" className="block size-5 shrink-0 -rotate-90" aria-hidden />
      </span>
    </button>
  )
}

/** Account Setting (Figma 914:38399), opened from the settings account card. */
export function AccountSettingScreen({
  surface,
  accountName,
  accountAddress,
  cardColor,
  avatarUrl,
  onBack,
  onOpenAccountName,
  onOpenCustomisation,
}: {
  surface: 'popup' | 'sidepanel'
  accountName: string
  accountAddress: string
  cardColor: string
  avatarUrl?: string
  onBack: () => void
  onOpenAccountName: () => void
  onOpenCustomisation: () => void
}) {
  return (
    <div
      className={[
        'flex h-full w-full min-h-0 flex-col overflow-y-auto bg-[#020202] px-6 pb-6',
        surface === 'sidepanel' ? 'pt-8' : 'pt-7',
      ].join(' ')}
    >
      <SettingsPageHeader title="Account Setting" onBack={onBack} />

      <div className="mt-[50px]">
        <WalletCard
          color={cardColor}
          name={accountName}
          address={accountAddress}
          avatarUrl={avatarUrl}
        />
      </div>

      <div className="mt-[43px] flex w-full flex-col items-start gap-1">
        <AccountSettingRow label="Account Name" value={accountName} onClick={onOpenAccountName} />
        <AccountSettingRow label="Customisation" onClick={onOpenCustomisation} />
      </div>
    </div>
  )
}
