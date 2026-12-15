import React from 'react'

import type { MultisigProposal } from '@latch/types'

import { proposalSummaryFromRow } from '../../lib/multisigProposal'
import { HistoryEmptyState } from '../history/HistoryEmptyState'
import { FlowPage } from '../../components/page/FlowPage'
import { MultisigProposalStatus } from './MultisigProposalStatus'
import { FLOW_CARD_CLASS, FlowError } from '../../components/page/flowUi'

export function MultisigProposalsScreen({
  proposals,
  loading,
  error,
  pendingCount,
  onBack,
  onOpenProposal,
}: {
  proposals: MultisigProposal[]
  loading: boolean
  error: string | null
  pendingCount: number
  onBack: () => void
  onOpenProposal: (id: string) => void
}) {
  return (
    <FlowPage
      title="Proposals"
      intro={
        pendingCount > 0
          ? `${pendingCount} need${pendingCount === 1 ? 's' : ''} your signature`
          : 'Multisig transaction requests'
      }
      onBack={onBack}
    >
      {error ? <FlowError>{error}</FlowError> : null}

      {!loading && !error && proposals.length === 0 ? (
        <div className="min-h-0 flex-1">
          <HistoryEmptyState
            title="No Proposals yet"
            subtitle="Transactions waiting for approval show up here."
          />
        </div>
      ) : null}

      {proposals.length > 0 ? (
        <div className="flex w-full shrink-0 flex-col gap-3">
          {proposals.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onOpenProposal(p.id)}
              className={`${FLOW_CARD_CLASS} flex flex-col gap-1 px-5 py-[14px] text-left`}
            >
              <span className="w-full truncate text-[16px] font-medium leading-6 text-white">
                {proposalSummaryFromRow(p)}
              </span>
              <span className="flex w-full items-center justify-between gap-3 text-[14px] font-normal leading-[22px]">
                <span className="text-[#706f6f]">
                  {p.threshold != null ? `${p.approvalCount ?? 0}/${p.threshold} approvals` : null}
                </span>
                <MultisigProposalStatus status={p.status} />
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </FlowPage>
  )
}
