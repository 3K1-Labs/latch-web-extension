import { ResultLayout, ResultPrimaryButton } from '../../components/ResultLayout'
import { SuccessMascot } from '../../components/ResultMascots'
import type { SessionKeyDraft } from './permissions/types'

export function SessionCreatedScreen({
  draft,
  onBack,
  onContinue,
}: {
  draft: SessionKeyDraft
  onBack: () => void
  onContinue: () => void
}) {
  return (
    <ResultLayout
      mascot={<SuccessMascot />}
      title="Session Created!"
      textGapClass="gap-[2.469px]"
      message={
        <p className="w-[303px] max-w-full break-words text-[18px] font-medium leading-[26px] text-[#706f6f]">
          The session key for <span className="text-white">{draft.name}</span> is now active. It
          will automatically expire in {draft.duration.toLowerCase()}.
        </p>
      }
      onBack={onBack}
      onClose={onContinue}
      footerPaddingClass="pb-2 pt-4"
      footer={<ResultPrimaryButton label="New Permissions" onClick={onContinue} />}
    />
  )
}
