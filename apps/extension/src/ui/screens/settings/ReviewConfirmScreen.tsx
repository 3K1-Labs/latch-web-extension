import { FlowPage } from '../../components/page/FlowPage'
import { FLOW_CARD_CLASS, FlowDetailRow } from '../../components/page/flowUi'
import { OnboardingPillButton } from '../../onboarding/components/OnboardingPillButton'
import { PermissionActionPill } from './permissions/PermissionActionPill'
import { PermissionsInfoCard } from './permissions/PermissionsInfoCard'
import { PermissionsProgressDots } from './permissions/PermissionsProgressDots'
import type { SessionKeyDraft } from './permissions/types'

export function ReviewConfirmScreen({
  draft,
  onBack,
  onConfirm,
}: {
  draft: SessionKeyDraft
  onBack: () => void
  onConfirm: () => void
}) {
  return (
    <FlowPage
      title="Review & Confirm"
      onBack={onBack}
      rightAction={<PermissionsProgressDots activeCount={3} />}
      footer={
        <OnboardingPillButton onClick={onConfirm}>Confirm &amp; Create Key</OnboardingPillButton>
      }
    >
      <div className={`${FLOW_CARD_CLASS} flex flex-col gap-1 px-5 py-4`}>
        <FlowDetailRow label="Session Name">
          <span className="min-w-0 truncate" title={draft.name}>
            {draft.name}
          </span>
        </FlowDetailRow>
        <FlowDetailRow label="Duration">{draft.duration}</FlowDetailRow>
        <FlowDetailRow label="Spending Limit">
          <span className="min-w-0 truncate">
            {draft.spendingLimitAmount} {draft.spendingLimitCurrency}
          </span>
        </FlowDetailRow>
        {/* Stacked: three action pills do not fit beside the label at popup width. */}
        <div className="flex w-full flex-col gap-2 py-2">
          <span className="text-[14px] font-normal leading-6 tracking-[0.28px] text-[#706f6f]">
            Allowed transactions
          </span>
          <div className="flex flex-wrap items-start gap-2">
            {draft.allowed.map((action) => (
              <PermissionActionPill key={action} action={action} />
            ))}
          </div>
        </div>
      </div>

      <PermissionsInfoCard title="Security Warning" tone="warning">
        This session will be able to perform actions on your behalf without requiring your explicit
        approval each time.
      </PermissionsInfoCard>
    </FlowPage>
  )
}
