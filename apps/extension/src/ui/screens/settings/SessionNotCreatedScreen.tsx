import { ResultLayout, ResultPrimaryButton } from '../../components/ResultLayout'
import { FailureMascot } from '../../components/ResultMascots'
import type { SessionKeyDraft } from './permissions/types'

export function SessionNotCreatedScreen({
  draft,
  onBack,
  onClose,
  onTryAgain,
}: {
  draft: SessionKeyDraft
  onBack: () => void
  onClose: () => void
  onTryAgain: () => void
}) {
  return (
    <ResultLayout
      mascot={<FailureMascot badgeLeft="84.28%" badgeTop="15.57%" />}
      title="Session Not Created!"
      textGapClass="gap-[2.469px]"
      message={
        <p className="w-[303px] max-w-full break-words text-[18px] font-medium leading-[26px] text-[#706f6f]">
          Could not create a session key for <span className="text-white">{draft.name}</span>.
        </p>
      }
      onBack={onBack}
      onClose={onClose}
      footerPaddingClass="pb-2 pt-4"
      footer={<ResultPrimaryButton label="Try Again" onClick={onTryAgain} />}
    />
  )
}
