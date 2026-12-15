import React from 'react'

import type { MultisigProposalDetail } from '@latch/types'

import { OnboardingPillButton } from '../../onboarding/components/OnboardingPillButton'
import { isMultisigRuleChangeKind, proposalSummaryFromRow } from '../../lib/multisigProposal'
import { proposalReadyToExecute } from '../../lib/multisigApprove'
import { truncateMiddle } from '../../lib/sendAddress'
import { CopyAddressChip } from '../settings/CopyAddressChip'
import { FlowPage } from '../../components/page/FlowPage'
import { MultisigProposalStatus } from './MultisigProposalStatus'
import { FLOW_CARD_CLASS, FlowDetailRow, FlowError } from '../../components/page/flowUi'

export function MultisigProposalDetailScreen({
  proposal,
  loading: _loading,
  error,
  notice,
  busy,
  needsMyApproval,
  approveLabel,
  approveBusyLabel,
  onBack,
  onApprove,
  onExecute,
  onRefresh,
}: {
  proposal: MultisigProposalDetail | null
  loading: boolean
  error: string | null
  /** Short success line, e.g. after a signer change executes. */
  notice?: string | null
  busy: boolean
  needsMyApproval: boolean
  approveLabel?: string
  approveBusyLabel?: string
  onBack: () => void
  onApprove: () => void
  onExecute: () => void
  onRefresh: () => void
}) {
  const ready = proposal ? proposalReadyToExecute(proposal) : false
  const recipient = proposal?.recipient?.trim()
  const ruleChangeParams =
    proposal && isMultisigRuleChangeKind(proposal.operationKind)
      ? (proposal.operationParams ?? {})
      : null
  const assetId = proposal?.assetId?.trim() ?? ''
  // Short codes already read in full in the title; contract ids are shortened there.
  const assetContractId = assetId.length > 12 ? assetId : null

  return (
    <FlowPage
      title="Proposal"
      onBack={onBack}
      footer={
        proposal ? (
          <>
            {needsMyApproval ? (
              <OnboardingPillButton disabled={busy} onClick={onApprove}>
                {busy ? (approveBusyLabel ?? 'Signing…') : (approveLabel ?? 'Approve')}
              </OnboardingPillButton>
            ) : null}
            {ready ? (
              <OnboardingPillButton disabled={busy} onClick={onExecute}>
                {busy ? 'Submitting…' : 'Execute Transaction'}
              </OnboardingPillButton>
            ) : null}
            <OnboardingPillButton
              variant="text"
              className="!text-white"
              disabled={busy}
              onClick={onRefresh}
            >
              Refresh Simulation
            </OnboardingPillButton>
          </>
        ) : undefined
      }
    >
      {proposal ? (
        <>
          <p className="w-full shrink-0 break-words text-center text-[24px] font-semibold leading-8 text-white">
            {proposalSummaryFromRow(proposal)}
          </p>
          <div className={`${FLOW_CARD_CLASS} flex flex-col gap-1 px-5 py-4`}>
            {recipient ? (
              <FlowDetailRow label="Recipient">
                <span title={recipient}>{truncateMiddle(recipient, 6, 6)}</span>
                <CopyAddressChip address={recipient} />
              </FlowDetailRow>
            ) : null}
            {assetContractId ? (
              <FlowDetailRow label="Asset">
                <span title={assetContractId}>{truncateMiddle(assetContractId, 6, 6)}</span>
                <CopyAddressChip address={assetContractId} />
              </FlowDetailRow>
            ) : null}
            {ruleChangeParams && typeof ruleChangeParams.gAddress === 'string' ? (
              <FlowDetailRow label="New signer">
                <span title={ruleChangeParams.gAddress}>
                  {truncateMiddle(ruleChangeParams.gAddress, 6, 6)}
                </span>
                <CopyAddressChip address={ruleChangeParams.gAddress} />
              </FlowDetailRow>
            ) : null}
            {ruleChangeParams && proposal?.operationKind === 'add_signer' ? (
              <FlowDetailRow label="Threshold">Unchanged</FlowDetailRow>
            ) : null}
            {ruleChangeParams && proposal?.operationKind === 'remove_signer' ? (
              <FlowDetailRow label="Threshold">Unchanged</FlowDetailRow>
            ) : null}
            <FlowDetailRow label="Status">
              <MultisigProposalStatus status={proposal.status} />
            </FlowDetailRow>
            {proposal.threshold != null ? (
              <FlowDetailRow label="Approvals">
                {proposal.approvalCount ?? proposal.approvals?.length ?? 0}/{proposal.threshold}
              </FlowDetailRow>
            ) : null}
          </div>
        </>
      ) : null}
      {notice ? (
        <p role="status" className="text-[14px] font-medium leading-[22px] text-[#8bb101]">
          {notice}
        </p>
      ) : null}
      {error ? <FlowError>{error}</FlowError> : null}
    </FlowPage>
  )
}
