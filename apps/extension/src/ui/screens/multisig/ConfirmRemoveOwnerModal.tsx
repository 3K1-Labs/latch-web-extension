import React from 'react'

import { BottomSheet } from '../../components/page/BottomSheet'
import { SecondaryPillButton } from '../../components/page/flowUi'

export function ConfirmRemoveOwnerModal({
  isOpen,
  walletName,
  onCancel,
  onConfirm,
}: {
  isOpen: boolean
  walletName: string
  onCancel: () => void
  onConfirm: () => void
}) {
  const displayName = walletName.trim() || 'Latch'

  return (
    <BottomSheet isOpen={isOpen} title="Remove Owner" onClose={onCancel}>
      <p className="break-words text-center text-[16px] font-normal leading-6 text-[#706f6f]">
        Are you sure you want to remove this owner from{' '}
        <span className="font-medium text-white">{displayName}</span>?
      </p>
      <div className="mt-[30px] flex w-full gap-3">
        <SecondaryPillButton className="!w-auto min-w-0 flex-1 !px-3" onClick={onCancel}>
          Cancel
        </SecondaryPillButton>
        <button
          type="button"
          onClick={onConfirm}
          className="flex h-12 min-w-0 flex-1 items-center justify-center rounded-[100px] bg-[#ea471e] px-3 py-3 text-[16px] font-medium leading-6 text-white"
        >
          Remove
        </button>
      </div>
    </BottomSheet>
  )
}
