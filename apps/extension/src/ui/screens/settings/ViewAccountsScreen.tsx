import React, { useState } from 'react'

import type { AccountMode } from '@latch/types'

import plusIconUrl from 'url:../../../../assets/accounts/icon-plus.svg'

import { AddAccountFlow } from './add-account/AddAccountFlow'
import { AddAccountModal } from './AddAccountModal'
import { ConfirmRemoveAccountModal } from './ConfirmRemoveAccountModal'
import { MyAccountRow } from './my-accounts/MyAccountRow'
import { useAllAccountAvatars } from './my-accounts/useAllAccountAvatars'
import { SettingsPageHeader } from './SettingsPageHeader'

export type ViewAccountItem = {
  id: string
  name: string
  address: string
  mode?: AccountMode
  /** Multisig only: number of owners, for the stacked avatars. */
  coOwnerCount?: number
}

/** Multisig wallets have at least two owners; fall back to that when the count is unknown. */
const DEFAULT_CO_OWNER_COUNT = 2

/**
 * My Accounts (Figma 932:26325). Tapping an account switches to it; the active one has
 * the green outline. "+" opens Add Account; the trash icon removes the account locally.
 */
export function ViewAccountsScreen({
  surface,
  accounts,
  activeAccountId,
  onBack,
  onSelectAccount,
  onAccountsChanged,
  onGoHome,
  onCreateMultisig,
  onDeleteAccount,
  onAddExistingMultisig,
}: {
  surface: 'popup' | 'sidepanel'
  accounts: ViewAccountItem[]
  activeAccountId?: string
  onBack: () => void
  onSelectAccount: (accountId: string) => void
  onAccountsChanged: () => void
  /** Leaves settings for Home (from an Add Account result). */
  onGoHome: () => void
  onCreateMultisig: () => void
  onDeleteAccount: (accountId: string) => Promise<void>
  onAddExistingMultisig: () => void
}) {
  const [addAccountModalOpen, setAddAccountModalOpen] = useState(false)
  const [addAccountFlowOpen, setAddAccountFlowOpen] = useState(false)
  const [pendingRemoval, setPendingRemoval] = useState<ViewAccountItem | null>(null)
  const [removing, setRemoving] = useState(false)
  const [removeError, setRemoveError] = useState<string | undefined>(undefined)
  const avatars = useAllAccountAvatars()

  async function confirmRemoval() {
    if (!pendingRemoval) return
    setRemoving(true)
    setRemoveError(undefined)
    try {
      await onDeleteAccount(pendingRemoval.id)
      setPendingRemoval(null)
    } catch (err) {
      setRemoveError(err instanceof Error ? err.message : 'Could not remove this account.')
    } finally {
      setRemoving(false)
    }
  }

  if (addAccountFlowOpen) {
    return (
      <AddAccountFlow
        surface={surface}
        onBack={() => setAddAccountFlowOpen(false)}
        onComplete={() => setAddAccountFlowOpen(false)}
        onGoHome={onGoHome}
        onAccountsChanged={onAccountsChanged}
      />
    )
  }

  return (
    <div
      className={[
        'flex h-full w-full min-h-0 flex-col overflow-y-auto bg-[#020202] px-6 pb-6',
        surface === 'sidepanel' ? 'pt-8' : 'pt-7',
      ].join(' ')}
    >
      <SettingsPageHeader
        title="My Accounts"
        onBack={onBack}
        rightAction={
          <button
            type="button"
            onClick={() => setAddAccountModalOpen(true)}
            className="relative size-10 shrink-0 overflow-clip rounded-[40px] border-2 border-solid border-[#76b101] bg-[#76b101] shadow-[-1px_8px_12px_0px_rgba(177,177,177,0.12)]"
            aria-label="Add account"
          >
            <img
              src={plusIconUrl}
              alt=""
              width={20}
              height={20}
              className="absolute left-1/2 top-1/2 block size-5 -translate-x-1/2 -translate-y-1/2"
              aria-hidden
            />
          </button>
        }
      />

      <div className="mt-10 flex w-full flex-col gap-4">
        {accounts.map((account) => (
          <MyAccountRow
            key={account.id}
            name={account.name}
            address={account.address}
            isMultisig={account.mode === 'multisig'}
            coOwnerCount={account.coOwnerCount ?? DEFAULT_CO_OWNER_COUNT}
            avatarUrl={avatars[account.id]}
            active={account.id === activeAccountId}
            onSelect={() => onSelectAccount(account.id)}
            onRemove={() => {
              setRemoveError(undefined)
              setPendingRemoval(account)
            }}
          />
        ))}
      </div>

      <AddAccountModal
        isOpen={addAccountModalOpen}
        onClose={() => setAddAccountModalOpen(false)}
        onSelectSmartAccount={() => {
          setAddAccountModalOpen(false)
          setAddAccountFlowOpen(true)
        }}
        onSelectMultisig={() => {
          setAddAccountModalOpen(false)
          onCreateMultisig()
        }}
        onSelectExistingMultisig={() => {
          setAddAccountModalOpen(false)
          onAddExistingMultisig()
        }}
      />

      <ConfirmRemoveAccountModal
        isOpen={Boolean(pendingRemoval)}
        accountName={pendingRemoval?.name ?? ''}
        busy={removing}
        error={removeError}
        onCancel={() => {
          if (removing) return
          setPendingRemoval(null)
          setRemoveError(undefined)
        }}
        onConfirm={() => void confirmRemoval()}
      />
    </div>
  )
}
