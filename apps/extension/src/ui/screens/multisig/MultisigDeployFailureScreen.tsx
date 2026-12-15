import React from 'react'

import { ResultLayout, ResultPrimaryButton } from '../../components/ResultLayout'
import { FailureMascot } from '../../components/ResultMascots'

export function MultisigDeployFailureScreen({
  walletName,
  errorDetail,
  onTryAgain,
  onClose,
}: {
  walletName: string
  errorDetail?: string | null
  onTryAgain: () => void
  onClose: () => void
}) {
  return (
    <ResultLayout
      mascot={<FailureMascot badgeLeft="84.28%" badgeTop="15.57%" />}
      title="Multisig not created!"
      textGapClass="gap-[2.469px]"
      message={
        <>
          <p className="w-[255px] max-w-full break-words text-[18px] font-medium leading-[26px] text-[#706f6f]">
            {walletName} was not set up. Click the button to try again.
          </p>
          {errorDetail?.trim() ? (
            <p className="mt-[6px] max-w-full break-words text-[12px] leading-5 text-[#706f6f]">
              {errorDetail.trim()}
            </p>
          ) : null}
        </>
      }
      onBack={onTryAgain}
      onClose={onClose}
      footerPaddingClass="pb-2 pt-4"
      footer={<ResultPrimaryButton label="Try Again" onClick={onTryAgain} />}
    />
  )
}
