import { useState } from 'react'

import { FLOW_CARD_CLASS, FlowDetailRow } from '../../components/page/flowUi'
import { PermissionActionPill } from './permissions/PermissionActionPill'
import { PermissionsHowItWorksModal } from './permissions/PermissionsHowItWorksModal'
import { PermissionsInfoCard } from './permissions/PermissionsInfoCard'
import type { SessionKeyPermission } from './permissions/types'

export function PermissionsPopulatedState({ sessions }: { sessions: SessionKeyPermission[] }) {
  const [howItWorksOpen, setHowItWorksOpen] = useState(false)

  return (
    <div className="flex w-full flex-col gap-3">
      <PermissionsInfoCard title="Session Keys & dApps">
        <p>
          Active sessions with temporary permissions. Revoking a session immediately removes its
          access.
        </p>
        <button
          type="button"
          className="mt-2 font-medium text-[#76b101]"
          onClick={() => setHowItWorksOpen(true)}
        >
          Learn how permissions work
        </button>
      </PermissionsInfoCard>

      {sessions.map((session) => (
        <div key={session.id} className={`${FLOW_CARD_CLASS} flex flex-col px-5 py-4`}>
          <p className="truncate text-[16px] font-medium leading-6 text-white" title={session.name}>
            {session.name}
          </p>
          <div className="mb-2 mt-2 flex flex-wrap items-start gap-2">
            {session.allowed.map((action) => (
              <PermissionActionPill key={action} action={action} />
            ))}
          </div>
          <FlowDetailRow label="Expires">{session.duration}</FlowDetailRow>
          <FlowDetailRow label="Limit">
            <span className="min-w-0 truncate">
              {session.spendingLimitAmount} {session.spendingLimitCurrency}
            </span>
          </FlowDetailRow>
        </div>
      ))}

      <PermissionsHowItWorksModal
        isOpen={howItWorksOpen}
        onClose={() => setHowItWorksOpen(false)}
      />
    </div>
  )
}
