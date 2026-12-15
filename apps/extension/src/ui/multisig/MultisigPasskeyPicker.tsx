import { Fingerprint } from 'lucide-react'

import type { StoredAccount } from '@latch/types'

import { AddAccountMethodRow } from '../screens/settings/add-account/AddAccountMethodRow'

export type MultisigPasskeyOption = {
  accountId: string
  label: string
}

export function MultisigPasskeyPicker({
  options,
  selectedAccountId,
  onSelect,
  disabled,
}: {
  options: MultisigPasskeyOption[]
  selectedAccountId?: string
  onSelect: (accountId: string) => void
  disabled?: boolean
}) {
  if (options.length === 0) return null

  return (
    <div
      role="radiogroup"
      aria-label="Choose a passkey on this device"
      className="flex w-full flex-col gap-3"
    >
      {options.map((option) => (
        <AddAccountMethodRow
          key={option.accountId}
          icon={Fingerprint}
          title={option.label}
          description="Uses this device's fingerprint, face or PIN"
          selected={option.accountId === selectedAccountId}
          disabled={disabled}
          onSelect={() => onSelect(option.accountId)}
        />
      ))}
    </div>
  )
}

export function toMultisigPasskeyOptions(
  accounts: StoredAccount[],
  labelForAccount: (account: StoredAccount, index: number) => string
): MultisigPasskeyOption[] {
  return accounts.map((account, index) => ({
    accountId: account.id,
    label: labelForAccount(account, index),
  }))
}
