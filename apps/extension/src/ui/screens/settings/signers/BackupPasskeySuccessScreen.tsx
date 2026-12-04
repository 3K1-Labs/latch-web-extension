import { ResultLayout, ResultPrimaryButton } from '../../../components/ResultLayout'
import { SuccessMascot } from '../../../components/ResultMascots'

export function BackupPasskeySuccessScreen({
  passkeyName,
  onBack,
  onViewSigners,
}: {
  passkeyName: string
  onBack: () => void
  onViewSigners: () => void
}) {
  return (
    <ResultLayout
      mascot={<SuccessMascot />}
      title="Backup Passkey Added!"
      textGapClass="gap-[2.469px]"
      message={
        <p className="w-[303px] max-w-full break-words text-[18px] font-medium leading-[26px] text-[#706f6f]">
          <span className="text-white">{passkeyName}</span> can now approve transactions for this
          wallet and restore it on a new device.
        </p>
      }
      onBack={onBack}
      onClose={onViewSigners}
      footerPaddingClass="pb-2 pt-4"
      footer={<ResultPrimaryButton label="View Signers" onClick={onViewSigners} />}
    />
  )
}
