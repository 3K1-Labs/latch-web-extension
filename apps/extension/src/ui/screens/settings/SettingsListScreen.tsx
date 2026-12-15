import React, { useMemo, useState } from 'react'
import { PanelRight } from 'lucide-react'

import addressBookIconUrl from 'url:../../../../assets/settings/icon-address-book.svg'
import bellIconUrl from 'url:../../../../assets/settings/icon-bell.svg'
import devicesIconUrl from 'url:../../../../assets/settings/icon-devices.svg'
import faceIdIconUrl from 'url:../../../../assets/settings/icon-face-id.svg'
import infoIconUrl from 'url:../../../../assets/settings/icon-info.svg'
import keyIconUrl from 'url:../../../../assets/settings/icon-key.svg'
import lockIconUrl from 'url:../../../../assets/settings/icon-lock.svg'
import supportIconUrl from 'url:../../../../assets/settings/icon-support.svg'
import toggleIconUrl from 'url:../../../../assets/settings/icon-toggle.svg'
import walletIconUrl from 'url:../../../../assets/settings/icon-wallet.svg'
import worldIconUrl from 'url:../../../../assets/settings/icon-world.svg'
import { PulsingDot } from '../../components/PulsingDot'
import { SettingsAccountCard } from './SettingsAccountCard'
import { SettingsPageHeader } from './SettingsPageHeader'
import { SettingsGroup, type SettingsRowItem } from './SettingsRow'
import { SettingsSearchField } from './SettingsSearchField'
import { SettingsToggle } from './SettingsToggle'

type Group = { key: string; label?: string; items: SettingsRowItem[] }

/** Settings page (Figma 914:37914). */
export function SettingsListScreen({
  surface,
  accountName,
  accountAddress,
  accountCount,
  avatarUrl,
  onBack,
  onOpenAccountSetting,
  onOpenAccounts,
  onOpenAddressBook,
  onOpenAccountSigners,
  onOpenPermissions,
  onOpenNetwork,
  onOpenHelp,
  onOpenMultisigProposals,
  pendingMultisigProposalCount,
  sidePanelEnabled,
  onChangeSidePanelEnabled,
  onLogout,
}: {
  surface: 'popup' | 'sidepanel'
  accountName: string
  accountAddress: string
  accountCount: number
  avatarUrl?: string
  onBack: () => void
  onOpenAccountSetting: () => void
  onOpenAccounts: () => void
  onOpenAddressBook: () => void
  onOpenAccountSigners?: () => void
  onOpenPermissions: () => void
  onOpenNetwork: () => void
  onOpenHelp: () => void
  onOpenMultisigProposals?: () => void
  pendingMultisigProposalCount?: number
  sidePanelEnabled?: boolean
  onChangeSidePanelEnabled?: (next: boolean) => void
  onLogout: () => void
}) {
  const [query, setQuery] = useState('')

  const groups = useMemo<Group[]>(() => {
    const account: SettingsRowItem[] = [
      {
        key: 'accounts',
        label: 'My Accounts',
        icon: walletIconUrl,
        value: accountCount,
        onClick: onOpenAccounts,
      },
      {
        key: 'addressBook',
        label: 'Address Book',
        icon: addressBookIconUrl,
        onClick: onOpenAddressBook,
      },
    ]
    // Not in the design: multisig accounts still need a way to their proposals.
    if (onOpenMultisigProposals) {
      account.push({
        key: 'proposals',
        label: 'Multisig Proposals',
        icon: walletIconUrl,
        value:
          pendingMultisigProposalCount && pendingMultisigProposalCount > 0 ? (
            <PulsingDot pulsing />
          ) : undefined,
        onClick: onOpenMultisigProposals,
      })
    }
    account.push({ key: 'recovery', label: 'Recovery Phrase', icon: keyIconUrl })

    const preferences: SettingsRowItem[] = [
      {
        key: 'network',
        label: 'Network',
        icon: worldIconUrl,
        iconClassName: 'size-[13.333px]',
        onClick: onOpenNetwork,
      },
      { key: 'notifications', label: 'Notifications', icon: bellIconUrl },
    ]
    // Not in the design: keeps the popup / side panel default switchable.
    if (onChangeSidePanelEnabled) {
      preferences.push({
        key: 'sidePanel',
        label: 'Side Panel',
        icon: <PanelRight className="size-4 text-[#8E8E8E]" strokeWidth={2} aria-hidden />,
        trailing: (
          <SettingsToggle
            checked={sidePanelEnabled ?? false}
            onChange={onChangeSidePanelEnabled}
            ariaLabel="Enable side panel"
          />
        ),
      })
    }

    return [
      { key: 'account', label: 'Account', items: account },
      {
        key: 'security',
        label: 'Security',
        items: [
          { key: 'biometrics', label: 'Allow Biometrics', icon: faceIdIconUrl },
          {
            key: 'signers',
            label: 'Signers',
            icon: devicesIconUrl,
            iconClassName: 'size-[14px]',
            onClick: onOpenAccountSigners,
          },
          { key: 'password', label: 'Password', icon: lockIconUrl },
          {
            key: 'permissions',
            label: 'Permissions',
            icon: toggleIconUrl,
            onClick: onOpenPermissions,
          },
        ],
      },
      { key: 'preferences', label: 'Preferences', items: preferences },
      {
        key: 'support',
        label: 'Support',
        items: [
          { key: 'help', label: 'Help & Support', icon: supportIconUrl, onClick: onOpenHelp },
          { key: 'about', label: 'About Latch', icon: infoIconUrl },
        ],
      },
      {
        key: 'logout',
        items: [{ key: 'logout', label: 'Log out', icon: walletIconUrl, onClick: onLogout }],
      },
    ]
  }, [
    accountCount,
    onOpenAccounts,
    onOpenAddressBook,
    onOpenMultisigProposals,
    pendingMultisigProposalCount,
    onOpenNetwork,
    onOpenHelp,
    onChangeSidePanelEnabled,
    sidePanelEnabled,
    onOpenAccountSigners,
    onOpenPermissions,
    onLogout,
  ])

  const needle = query.trim().toLowerCase()
  const visibleGroups = needle
    ? groups
        .map((g) => ({
          ...g,
          items: g.items.filter((item) => item.label.toLowerCase().includes(needle)),
        }))
        .filter((g) => g.items.length > 0)
    : groups

  return (
    <div
      className={[
        'flex h-full w-full min-h-0 flex-col overflow-y-auto bg-[#020202] px-6 pb-6',
        surface === 'sidepanel' ? 'pt-8' : 'pt-7',
      ].join(' ')}
    >
      <SettingsPageHeader title="Settings" onBack={onBack} />

      <div className="mt-[41px]">
        <SettingsSearchField value={query} onChange={setQuery} />
      </div>

      <div className="mt-[15px]">
        <SettingsAccountCard
          name={accountName}
          address={accountAddress}
          avatarUrl={avatarUrl}
          onOpen={onOpenAccountSetting}
        />
      </div>

      <div className="mt-[22px] flex w-full flex-col items-start gap-6">
        {visibleGroups.map((g) => (
          <SettingsGroup key={g.key} label={g.label} items={g.items} />
        ))}
      </div>
    </div>
  )
}
