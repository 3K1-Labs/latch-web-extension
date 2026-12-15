import React from 'react'

import { ResultLayout, ResultPrimaryButton } from '../../components/ResultLayout'
import { FailureMascot } from '../../components/ResultMascots'
import { fiatToCrypto } from '../../lib/sendAmount'
import type { SendDraft } from '../../types/send'
import { formatResultRecipient, sendFailureMessage } from './sendResultCopy'

/**
 * Token not Sent! (Figma 908:20058). The ✕ bubble (909:20403) sits at 281.5×52 inside the
 * 334px mascot. Try Again sits where Back to Home does on the success screen.
 */
export function SendFailureScreen({
  draft,
  errorDetail,
  priceUsd,
  onBack,
  onClose,
  onTryAgain,
}: {
  surface: 'popup' | 'sidepanel'
  draft: SendDraft
  errorDetail?: string
  priceUsd: number | null
  onBack: () => void
  onClose: () => void
  onTryAgain: () => void
}) {
  const token = draft.token!
  const cryptoAmount =
    draft.inputMode === 'crypto'
      ? draft.amount
      : (fiatToCrypto(draft.amount, priceUsd) ?? draft.amount)

  return (
    <ResultLayout
      mascot={<FailureMascot badgeLeft="84.28%" badgeTop="15.57%" />}
      title="Token not Sent!"
      textGapClass="gap-[2.469px]"
      message={
        <>
          <p className="w-[331px] max-w-full text-[18px] font-medium leading-[26px] text-[#706f6f]">
            {sendFailureMessage(
              cryptoAmount,
              token.code,
              formatResultRecipient(draft.recipientAddress, draft.recipientName)
            )}
          </p>
          {errorDetail?.trim() ? (
            <p className="mt-[6px] break-words text-[12px] leading-5 text-[#706f6f]">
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
  )
}
