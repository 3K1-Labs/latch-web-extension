import React from 'react'
import { Fingerprint, Trash2, UserRound } from 'lucide-react'

import type { MultisigDraftMember } from '@latch/types'

import { memberDisplayAddress, memberTypeLabel } from '../../lib/multisigMembers'
import {
  FLOW_CARD_CLASS,
  FlowEmptyCard,
  FlowIconDisc,
  FlowSection,
} from '../../components/page/flowUi'

export function MultisigMemberRow({
  member,
  badge,
  onRemove,
}: {
  member: MultisigDraftMember
  badge?: string
  onRemove?: () => void
}) {
  const label = member.label ?? 'Owner'
  const address = memberDisplayAddress(member)
  const typeLabel = badge ?? memberTypeLabel(member.memberType)

  return (
    <div className={`${FLOW_CARD_CLASS} flex items-center gap-3 px-4 py-[14px]`}>
      <FlowIconDisc icon={member.memberType === 'passkey' ? Fingerprint : UserRound} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-[16px] font-medium leading-6 text-white">{label}</span>
          <span
            className={[
              'shrink-0 rounded-full px-2 text-[12px] font-medium leading-5',
              badge
                ? 'bg-[rgba(118,177,1,0.16)] text-[#8bb101]'
                : 'bg-[rgba(241,246,225,0.08)] text-[#a09f9f]',
            ].join(' ')}
          >
            {typeLabel}
          </span>
        </div>
        {address ? (
          <span className="truncate text-[14px] font-normal leading-[22px] text-[#706f6f]">
            {address}
          </span>
        ) : null}
      </div>
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${label}`}
          className="inline-flex size-6 shrink-0 items-center justify-center text-[#706f6f] transition-colors hover:text-[#ea471e]"
        >
          <Trash2 className="size-4" strokeWidth={1.5} aria-hidden />
        </button>
      ) : null}
    </div>
  )
}

export function MultisigMembersSection({
  title,
  action,
  members,
  emptyLabel,
  youMemberId,
  onRemoveMember,
}: {
  title: string
  action?: React.ReactNode
  members: MultisigDraftMember[]
  emptyLabel?: string
  youMemberId?: string
  onRemoveMember?: (memberId: string) => void
}) {
  return (
    <FlowSection label={title} action={action}>
      {members.length === 0 ? (
        <FlowEmptyCard>{emptyLabel ?? 'No owners added yet.'}</FlowEmptyCard>
      ) : (
        members.map((member) => (
          <MultisigMemberRow
            key={member.id}
            member={member}
            badge={youMemberId && member.id === youMemberId ? 'You' : undefined}
            onRemove={onRemoveMember ? () => onRemoveMember(member.id) : undefined}
          />
        ))
      )}
    </FlowSection>
  )
}
