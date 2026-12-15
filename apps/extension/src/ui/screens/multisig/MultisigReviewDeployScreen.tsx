import React from 'react'

import type { MultisigPredictResponse } from '@latch/types'

import { LoadingScreen } from '../../components/LoadingScreen'
import { truncateMiddle } from '../../lib/sendAddress'
import { OnboardingPillButton } from '../../onboarding/components/OnboardingPillButton'
import { CopyAddressChip } from '../settings/CopyAddressChip'
import { FlowPage } from '../../components/page/FlowPage'
import { FLOW_CARD_CLASS, FlowDetailRow, FlowError } from '../../components/page/flowUi'

export function MultisigReviewDeployScreen({
  walletName,
  threshold,
  memberCount,
  predicted,
  predictLoading,
  predictError,
  deployBusy,
  deployError,
  onBack,
  onDeploy,
}: {
  walletName: string
  threshold: number
  memberCount: number
  predicted: MultisigPredictResponse | null
  predictLoading: boolean
  predictError: string | null
  deployBusy: boolean
  deployError: string | null
  onBack: () => void
  onDeploy: () => void
}) {
  const address = predicted?.smartAccountAddress ?? ''
  const error = predictError ?? deployError

  return (
    <FlowPage
      title="Review & Deploy"
      intro="Deploy your multisig wallet on-chain."
      onBack={onBack}
      footer={
        <OnboardingPillButton
          disabled={deployBusy || predictLoading || !address}
          onClick={onDeploy}
        >
          Deploy Wallet
        </OnboardingPillButton>
      }
    >
      <div className={`${FLOW_CARD_CLASS} flex flex-col gap-1 px-5 py-4`}>
        <FlowDetailRow label="Wallet Name">
          <span className="min-w-0 truncate">{walletName}</span>
        </FlowDetailRow>
        <FlowDetailRow label="Threshold">
          {threshold} of {memberCount}
        </FlowDetailRow>
        <FlowDetailRow label="Wallet Address">
          {predictLoading ? (
            'Computing…'
          ) : address ? (
            <>
              <span title={address}>{truncateMiddle(address, 6, 6)}</span>
              <CopyAddressChip address={address} />
            </>
          ) : (
            '—'
          )}
        </FlowDetailRow>
      </div>

      {error ? <FlowError>{error}</FlowError> : null}

      {deployBusy ? (
        <LoadingScreen
          label="Deploying Wallet..."
          description="Deploying your multisig wallet to the Stellar network. This only takes a moment."
        />
      ) : null}
    </FlowPage>
  )
}
