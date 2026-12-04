import { BottomSheet } from '../../../components/page/BottomSheet'
import { FlowError, SecondaryPillButton } from '../../../components/page/flowUi'

export function ConfirmRemoveSignerModal({
  isOpen,
  signerName,
  busy,
  error,
  onCancel,
  onConfirm,
}: {
  isOpen: boolean
  signerName: string
  busy?: boolean
  error?: string
  onCancel: () => void
  onConfirm: () => void
}) {
  const displayName = signerName.trim() || 'this passkey'

  return (
    <BottomSheet isOpen={isOpen} title="Remove Signer" onClose={onCancel}>
      <p className="break-words text-center text-[16px] font-normal leading-6 text-[#706f6f]">
        <span className="font-medium text-white">{displayName}</span> will no longer be able to sign
        for this wallet, and it will stop working for recovery. You will approve this with your
        current passkey.
      </p>
      {error ? (
        <div className="mt-4 text-center">
          <FlowError>{error}</FlowError>
        </div>
      ) : null}
      <div className="mt-[30px] flex w-full gap-3">
        <SecondaryPillButton
          className="!w-auto min-w-0 flex-1 !px-3"
          onClick={onCancel}
          disabled={busy}
        >
          Cancel
        </SecondaryPillButton>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className="flex h-12 min-w-0 flex-1 items-center justify-center rounded-[100px] bg-[#ea471e] px-3 py-3 text-[16px] font-medium leading-6 text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? 'Removing…' : 'Remove'}
        </button>
      </div>
    </BottomSheet>
  )
}
