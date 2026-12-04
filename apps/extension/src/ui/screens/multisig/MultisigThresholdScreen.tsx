import React, { useMemo, useState } from 'react'
import { UsersRound } from 'lucide-react'

import { OnboardingPillButton } from '../../onboarding/components/OnboardingPillButton'
import { AddAccountMethodRow } from '../settings/add-account/AddAccountMethodRow'
import { FlowPage } from '../../components/page/FlowPage'

export function MultisigThresholdScreen({
  memberCount,
  initialThreshold,
  onBack,
  onContinue,
}: {
  memberCount: number
  initialThreshold?: number
  onBack: () => void
  onContinue: (threshold: number) => void
}) {
  const max = Math.max(memberCount, 1)
  const [threshold, setThreshold] = useState(initialThreshold ?? Math.min(2, max))

  const options = useMemo(() => Array.from({ length: max }, (_, i) => i + 1), [max])

  return (
    <FlowPage
      title="Signature Threshold"
      intro="How many owners must approve each transaction?"
      onBack={onBack}
      footer={
        <OnboardingPillButton onClick={() => onContinue(threshold)}>Continue</OnboardingPillButton>
      }
    >
      <div
        role="radiogroup"
        aria-label="Signature threshold"
        className="flex w-full shrink-0 flex-col gap-3"
      >
        {options.map((n) => (
          <AddAccountMethodRow
            key={n}
            icon={UsersRound}
            title={`${n} of ${memberCount}`}
            description={`${n} approval${n === 1 ? '' : 's'} required`}
            selected={threshold === n}
            onSelect={() => setThreshold(n)}
          />
        ))}
      </div>
    </FlowPage>
  )
}
