import { ResultLayout, ResultPrimaryButton } from '../../../components/ResultLayout'
import { FailureMascot } from '../../../components/ResultMascots'

/**
 * Account not created! (Figma 932:29522). The ✕ bubble (932:29547) sits at 281.5×52 inside
 * the 334px mascot, as on Token not Sent.
 */
export function AddAccountFailureScreen({
  surface,
  accountName,
  errorDetail,
  onBack,
  onClose,
  onTryAgain,
}: {
  surface: 'popup' | 'sidepanel'
  accountName: string
  errorDetail?: string | null
  onBack: () => void
  onClose: () => void
  onTryAgain: () => void
}) {
  return (
    <div
      className={[
        'flex h-full w-full min-h-0 flex-col bg-[#020202] px-6 pb-6',
        surface === 'sidepanel' ? 'pt-8' : 'pt-7',
      ].join(' ')}
    >
      <ResultLayout
        mascot={<FailureMascot badgeLeft="84.28%" badgeTop="15.57%" />}
        title="Account not created!"
        textGapClass="gap-[2.469px]"
        message={
          <>
            <p className="w-[255px] max-w-full break-words text-[18px] font-medium leading-[26px] text-[#706f6f]">
              {accountName} was not set up. Click the button to try again.
            </p>
            {errorDetail?.trim() ? (
              <p className="mt-[6px] max-w-full break-words text-[12px] leading-5 text-[#706f6f]">
                {errorDetail.trim()}
              </p>
            ) : null}
          </>
        }
        onBack={onBack}
        onClose={onClose}
        footerPaddingClass="pb-2 pt-4"
        footer={
          <div className="flex w-full flex-col gap-[15px]">
            <ResultPrimaryButton label="Try Again" onClick={onTryAgain} />
            {/* Keeps Try Again level with Back to Home on the success screen. */}
            <div className="h-12 shrink-0" aria-hidden />
          </div>
        }
      />
    </div>
  )
}
