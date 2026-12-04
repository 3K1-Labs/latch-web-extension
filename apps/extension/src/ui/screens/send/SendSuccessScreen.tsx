import React from 'react'

import { ResultLayout, ResultPrimaryButton } from '../../components/ResultLayout'
import { SuccessMascot } from '../../components/ResultMascots'
import { fiatToCrypto } from '../../lib/sendAmount'
import type { SendDraft, SendResult } from '../../types/send'
import { formatResultRecipient, sendSuccessMessage } from './sendResultCopy'
import { SendViewTransactionLink } from './SendViewTransactionLink'

/** Token Sent! (Figma 908:19712). A multisig send shows the proposal it created instead. */
export function SendSuccessScreen({
  draft,
  result,
  priceUsd,
  network = 'testnet',
  onBack,
  onClose,
  onContinue,
  onViewReceipt,
}: {
  surface: 'popup' | 'sidepanel'
  draft: SendDraft
  result: SendResult
  priceUsd: number | null
  network?: import('@latch/types').Network
  onBack: () => void
  onClose: () => void
  onContinue: () => void
  onViewReceipt: () => void
}) {
  const token = draft.token!
  const cryptoAmount =
    draft.inputMode === 'crypto'
      ? draft.amount
      : (fiatToCrypto(draft.amount, priceUsd) ?? draft.amount)
  const isProposal = Boolean(result.proposalId)
  const showViewTransaction = Boolean(result.hash) && !isProposal

  return (
    <ResultLayout
      mascot={<SuccessMascot />}
      title={isProposal ? 'Proposal Created!' : 'Token Sent!'}
      textGapClass="gap-[2.469px]"
      message={
        <p className="w-[303px] max-w-full text-[18px] font-medium leading-[26px] text-[#706f6f]">
          {isProposal
            ? 'Co-owners must approve before this send can execute. You can approve now from the proposal screen.'
            : sendSuccessMessage(
                cryptoAmount,
                token.code,
                formatResultRecipient(draft.recipientAddress, draft.recipientName)
              )}
        </p>
      }
      onBack={onBack}
      onClose={onClose}
      footerPaddingClass="pb-2 pt-4"
      footer={
        <div className="flex w-full flex-col gap-[15px]">
          <ResultPrimaryButton
            label={isProposal ? 'View Proposal' : 'Back to Home'}
            onClick={onContinue}
          />
          {showViewTransaction ? (
            <SendViewTransactionLink hash={result.hash!} network={network} onView={onViewReceipt} />
          ) : null}
        </div>
      }
    />
  )
}
