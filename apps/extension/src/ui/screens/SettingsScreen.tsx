import React, { useState } from 'react'

import { useAccountCustomization } from '../hooks/useAccountCustomization'
import { imageFileToAvatarDataUrl } from '../lib/accountCustomization'

import { AccountNameScreen } from './settings/account/AccountNameScreen'
import { AccountSettingScreen } from './settings/account/AccountSettingScreen'
import { CustomisationScreen } from './settings/account/CustomisationScreen'
import { AccountInformationScreen } from './settings/AccountInformationScreen'
import { AddressBookScreen } from './settings/AddressBookScreen'
import { ConfirmLogoutModal } from './settings/ConfirmLogoutModal'
import { DeveloperModeConfirmSheet } from './settings/DeveloperModeConfirmSheet'
import { HelpSupportScreen } from './settings/HelpSupportScreen'
import { NetworkScreen, type NetworkChoice } from './settings/NetworkScreen'
import { PermissionsFlow } from './settings/PermissionsFlow'
import { ProfileMenu } from './settings/ProfileMenu'
import { SettingsListScreen } from './settings/SettingsListScreen'
import { ViewAccountsScreen, type ViewAccountItem } from './settings/ViewAccountsScreen'

type SettingsView =
  | 'menu'
  | 'settings'
  | 'accountInformation'
  | 'viewAccounts'
  | 'addressBook'
  | 'permissions'
  | 'network'
  | 'helpSupport'
  | 'accountSetting'
  | 'accountName'
  | 'customisation'

export function SettingsScreen({
  surface,
  accountName,
  accountAddress,
  accounts,
  activeAccountId,
  sidePanelEnabled,
  onChangeSidePanelEnabled,
  onSaveAccountName,
  onSelectAccount,
  onAccountsChanged,
  onCreateMultisig,
  onAddExistingMultisig,
  onDeleteAccount,
  onOpenMultisigWallets,
  onOpenExplore,
  onOpenHistory,
  onOpenAccountSigners,
  onOpenAccessRules,
  onOpenMultisigProposals,
  pendingMultisigProposalCount,
  networkLabel,
  recentRecipients,
  knownNamesByAddress,
  developerModeEnabled,
  developerApiTarget = 'staging',
  previewApiHost = null,
  onDeveloperModeApplied,
  onClose,
  onLogout,
}: {
  surface: 'popup' | 'sidepanel'
  accountName: string
  accountAddress: string
  accounts: ViewAccountItem[]
  activeAccountId?: string
  biometricsEnabled: boolean
  onChangeBiometricsEnabled: (next: boolean) => void
  sidePanelEnabled?: boolean
  onChangeSidePanelEnabled?: (next: boolean) => void
  onSaveAccountName?: (walletName: string) => void
  onSelectAccount?: (accountId: string) => void
  onAccountsChanged?: () => void
  onCreateMultisig?: () => void
  onAddExistingMultisig?: () => void
  onDeleteAccount?: (accountId: string) => Promise<void>
  onOpenMultisigWallets?: () => void
  onOpenExplore?: () => void
  onOpenHistory?: () => void
  onOpenAccountSigners?: () => void
  /** Context-rules Permissions (feature flag). When unset, Permissions opens the old mock. */
  onOpenAccessRules?: () => void
  onOpenMultisigProposals?: () => void
  pendingMultisigProposalCount?: number
  networkLabel: string
  /** Newest-first addresses this account recently sent to (Address Book "Most Recent"). */
  recentRecipients: string[]
  /** Labels for the user's own wallets, keyed by address. */
  knownNamesByAddress: Record<string, string>
  developerModeEnabled: boolean
  developerApiTarget?: 'staging' | 'preview'
  previewApiHost?: string | null
  onDeveloperModeApplied: () => void | Promise<void>
  onClose: () => void
  onLogout: () => void | Promise<void>
}) {
  const [view, setView] = useState<SettingsView>('menu')
  // Sub-screens open from the profile menu or the settings list; Back returns there.
  const [returnTo, setReturnTo] = useState<'menu' | 'settings'>('menu')
  const openFrom = (from: 'menu' | 'settings', next: SettingsView) => {
    setReturnTo(from)
    setView(next)
  }
  const [pendingNetworkChoice, setPendingNetworkChoice] = useState<NetworkChoice | null>(null)
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false)
  const [logoutBusy, setLogoutBusy] = useState(false)
  const [logoutError, setLogoutError] = useState<string | undefined>(undefined)

  const { customization, update: updateCustomization } = useAccountCustomization(
    activeAccountId ?? (accountAddress !== '—' ? accountAddress : undefined)
  )

  const pickAvatar = (file: File) => {
    void imageFileToAvatarDataUrl(file)
      .then((avatarDataUrl) => updateCustomization({ avatarDataUrl }))
      .catch(() => {})
  }

  const handleClose = () => {
    setView('menu')
    onClose()
  }

  async function confirmLogout() {
    setLogoutBusy(true)
    setLogoutError(undefined)
    try {
      await onLogout()
      setLogoutConfirmOpen(false)
    } catch (err) {
      setLogoutError(err instanceof Error ? err.message : 'Could not log out.')
    } finally {
      setLogoutBusy(false)
    }
  }

  if (view === 'network') {
    return (
      <>
        <NetworkScreen
          surface={surface}
          current={
            !developerModeEnabled
              ? 'mainnet'
              : developerApiTarget === 'preview'
                ? 'preview'
                : 'testnet'
          }
          previewApiHost={previewApiHost}
          onSelect={(choice) => setPendingNetworkChoice(choice)}
          onBack={() => setView('settings')}
        />
        <DeveloperModeConfirmSheet
          isOpen={pendingNetworkChoice != null}
          choice={pendingNetworkChoice ?? 'mainnet'}
          previewApiHost={previewApiHost}
          onClose={() => setPendingNetworkChoice(null)}
          onApplied={onDeveloperModeApplied}
        />
      </>
    )
  }

  if (view === 'helpSupport') {
    return <HelpSupportScreen surface={surface} onBack={() => setView('settings')} />
  }

  if (view === 'addressBook') {
    return (
      <AddressBookScreen
        surface={surface}
        networkLabel={networkLabel}
        recentRecipients={recentRecipients}
        knownNamesByAddress={knownNamesByAddress}
        onBack={() => setView(returnTo)}
      />
    )
  }

  if (view === 'permissions') {
    return <PermissionsFlow surface={surface} onBackToSettings={() => setView(returnTo)} />
  }

  if (view === 'viewAccounts') {
    return (
      <ViewAccountsScreen
        surface={surface}
        accounts={accounts}
        activeAccountId={activeAccountId}
        onBack={() => setView(returnTo)}
        onAccountsChanged={() => onAccountsChanged?.()}
        onGoHome={handleClose}
        onCreateMultisig={() => onCreateMultisig?.()}
        onAddExistingMultisig={() => onAddExistingMultisig?.()}
        onDeleteAccount={async (accountId) => {
          await onDeleteAccount?.(accountId)
          onAccountsChanged?.()
        }}
        onSelectAccount={(accountId) => {
          if (accountId !== activeAccountId) onSelectAccount?.(accountId)
          setView(returnTo)
        }}
      />
    )
  }

  if (view === 'accountInformation') {
    return (
      <AccountInformationScreen
        surface={surface}
        accountName={accountName}
        accountAddress={accountAddress}
        avatarUrl={customization.avatarDataUrl}
        onPickAvatar={pickAvatar}
        onBack={() => setView(returnTo)}
        onSave={(walletName) => {
          onSaveAccountName?.(walletName)
          setView(returnTo)
        }}
      />
    )
  }

  if (view === 'accountSetting') {
    return (
      <AccountSettingScreen
        surface={surface}
        accountName={accountName}
        accountAddress={accountAddress}
        cardColor={customization.color}
        avatarUrl={customization.avatarDataUrl}
        onBack={() => setView('settings')}
        onOpenAccountName={() => setView('accountName')}
        onOpenCustomisation={() => setView('customisation')}
      />
    )
  }

  if (view === 'accountName') {
    return (
      <AccountNameScreen
        surface={surface}
        accountName={accountName}
        onSave={(name) => onSaveAccountName?.(name)}
        onBack={() => setView('accountSetting')}
      />
    )
  }

  if (view === 'customisation') {
    return (
      <CustomisationScreen
        surface={surface}
        accountName={accountName}
        accountAddress={accountAddress}
        color={customization.color}
        avatarUrl={customization.avatarDataUrl}
        onChangeColor={(color) => updateCustomization({ color })}
        onPickAvatar={pickAvatar}
        onSaveName={(name) => onSaveAccountName?.(name)}
        onBack={() => setView('accountSetting')}
      />
    )
  }

  if (view === 'menu') {
    return (
      <ProfileMenu
        surface={surface}
        accountName={accountName}
        accountAddress={accountAddress}
        onOpenAccounts={() => openFrom('menu', 'viewAccounts')}
        onOpenProfile={() => openFrom('menu', 'accountInformation')}
        onOpenExplore={onOpenExplore}
        onOpenMultisigWallets={onOpenMultisigWallets}
        onOpenHistory={onOpenHistory}
        onOpenSettings={() => setView('settings')}
        onClose={handleClose}
      />
    )
  }

  return (
    <div className="relative h-full w-full">
      <SettingsListScreen
        surface={surface}
        accountName={accountName}
        accountAddress={accountAddress}
        accountCount={accounts.length}
        avatarUrl={customization.avatarDataUrl}
        onBack={() => setView('menu')}
        onOpenAccountSetting={() => setView('accountSetting')}
        onOpenAccounts={() => openFrom('settings', 'viewAccounts')}
        onOpenAddressBook={() => openFrom('settings', 'addressBook')}
        onOpenAccountSigners={onOpenAccountSigners}
        onOpenPermissions={onOpenAccessRules ?? (() => openFrom('settings', 'permissions'))}
        onOpenNetwork={() => setView('network')}
        onOpenHelp={() => setView('helpSupport')}
        onOpenMultisigProposals={onOpenMultisigProposals}
        pendingMultisigProposalCount={pendingMultisigProposalCount}
        sidePanelEnabled={sidePanelEnabled}
        onChangeSidePanelEnabled={onChangeSidePanelEnabled}
        onLogout={() => {
          setLogoutError(undefined)
          setLogoutConfirmOpen(true)
        }}
      />

      <ConfirmLogoutModal
        isOpen={logoutConfirmOpen}
        busy={logoutBusy}
        error={logoutError}
        onCancel={() => {
          if (logoutBusy) return
          setLogoutConfirmOpen(false)
          setLogoutError(undefined)
        }}
        onConfirm={() => void confirmLogout()}
      />
    </div>
  )
}
