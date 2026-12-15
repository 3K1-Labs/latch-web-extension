import React, { useEffect } from 'react'
import { createPortal } from 'react-dom'

import multisigCreateIconUrl from 'url:../../../../assets/accounts/icon-multisig-create.svg'
import multisigExistingIconUrl from 'url:../../../../assets/accounts/icon-multisig-existing.svg'
import smartAccountIconUrl from 'url:../../../../assets/accounts/icon-smart-account.svg'

import { SettingsPageHeader } from './SettingsPageHeader'

/** Option row (Figma 932:26617): 40px #1D1D1D disc with a 24px icon, title + description. */
function AddAccountOptionRow({
  iconUrl,
  title,
  description,
  highlighted = false,
  onClick,
}: {
  iconUrl: string
  title: string
  description: string
  /** The first option sits on the `input-box` surface (#0F0F0F) in the design. */
  highlighted?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        'flex w-full items-start gap-5 rounded-[20px] px-6 py-4 text-left',
        highlighted ? 'bg-[#0f0f0f]' : '',
      ].join(' ')}
    >
      <span className="relative size-10 shrink-0 overflow-clip rounded-[1000px] bg-[#1d1d1d]">
        <img
          src={iconUrl}
          alt=""
          width={24}
          height={24}
          className="absolute left-2 top-2 block size-6"
          aria-hidden
        />
      </span>
      <span className="flex min-w-0 flex-1 flex-col items-start gap-[6px]">
        <span className="w-full text-[16px] font-medium leading-6 text-white">{title}</span>
        <span className="w-full text-[14px] font-normal leading-5 tracking-[0.14px] text-[#706f6f]">
          {description}
        </span>
      </span>
    </button>
  )
}

/** Add Account sheet (Figma 932:26605), opened from My Accounts "+". Back closes it. */
export function AddAccountModal({
  isOpen,
  onClose,
  onSelectSmartAccount,
  onSelectMultisig,
  onSelectExistingMultisig,
}: {
  isOpen: boolean
  onClose: () => void
  onSelectSmartAccount: () => void
  onSelectMultisig: () => void
  onSelectExistingMultisig: () => void
}) {
  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center">
      <button
        type="button"
        className="absolute inset-0 bg-[#121212]/90"
        aria-label="Close add account dialog"
        onClick={onClose}
      />
      <div
        className="relative z-10 w-full overflow-clip rounded-[40px] bg-[#020202] px-6 pb-6 pt-[18px] animate-screenIn"
        role="dialog"
        aria-modal="true"
        aria-label="Add Account"
      >
        <SettingsPageHeader title="Add Account" onBack={onClose} />

        <div className="mt-[50px] flex w-full flex-col gap-5">
          <AddAccountOptionRow
            highlighted
            iconUrl={smartAccountIconUrl}
            title="Create Smart Account"
            description="Set up a smart account with advanced security and flexible permissions."
            onClick={onSelectSmartAccount}
          />
          <AddAccountOptionRow
            iconUrl={multisigCreateIconUrl}
            title="Create Multisig Wallet"
            description="Create a wallet that requires multiple approvals."
            onClick={onSelectMultisig}
          />
          <AddAccountOptionRow
            iconUrl={multisigExistingIconUrl}
            title="Add Existing Multisig Wallet"
            description="Paste the address of a Multisig wallet you already co-own"
            onClick={onSelectExistingMultisig}
          />
        </div>
      </div>
    </div>,
    document.body
  )
}
