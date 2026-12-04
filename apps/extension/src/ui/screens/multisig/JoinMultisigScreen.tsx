import React from 'react'

import type { MultisigJoinPreviewResponse } from '@latch/types'

import { draftMemberCount } from '../../lib/multisigMembers'
import {
  MultisigPasskeyPicker,
  type MultisigPasskeyOption,
} from '../../multisig/MultisigPasskeyPicker'
import { OnboardingPillButton } from '../../onboarding/components/OnboardingPillButton'
import { MultisigMembersSection } from './MultisigMembersSection'
import { FlowPage } from '../../components/page/FlowPage'
import {
  FLOW_CARD_CLASS,
  FlowDetailRow,
  FlowEmptyCard,
  FlowError,
  FlowHint,
  SecondaryPillButton,
  FlowSection,
} from '../../components/page/flowUi'

export function JoinMultisigScreen({
  preview,
  previewLoading,
  previewError,
  joinBusy,
  joinError,
  canReusePasskey,
  passkeyOptions,
  selectedPasskeyAccountId,
  onSelectPasskeyAccountId,
  hideBack,
  onBack,
  onJoinWithExistingPasskey,
  onJoinWithNewPasskey,
  flowVariant = 'draft',
  waiting = false,
}: {
  preview: MultisigJoinPreviewResponse | null
  previewLoading: boolean
  previewError: string | null
  joinBusy: boolean
  joinError: string | null
  canReusePasskey: boolean
  passkeyOptions?: MultisigPasskeyOption[]
  selectedPasskeyAccountId?: string
  onSelectPasskeyAccountId?: (accountId: string) => void
  hideBack?: boolean
  onBack: () => void
  onJoinWithExistingPasskey: () => void
  onJoinWithNewPasskey: () => void
  /** Cosign v1 join uses relay + membership discovery after deploy. */
  flowVariant?: 'cosign' | 'draft'
  waiting?: boolean
}) {
  const members = preview?.members ?? preview?.draft?.members ?? []
  const threshold = preview?.threshold ?? preview?.draft?.threshold
  const ownerCount = draftMemberCount({
    members,
    validMemberCount: preview?.validMemberCount ?? preview?.draft?.validMemberCount,
  })

  const blocked = joinBusy || previewLoading || Boolean(previewError)

  const intro =
    flowVariant === 'cosign'
      ? waiting
        ? 'Your device is registered. Waiting for the wallet owner to finish granting access.'
        : canReusePasskey
          ? 'Sign in with your passkey to register this device for the shared wallet.'
          : 'Sign in with a passkey or seed account, then register this device for the shared wallet.'
      : canReusePasskey
        ? 'Use your existing Latch passkey or create a new one for this wallet.'
        : 'Add your passkey as a co-owner before the wallet is deployed.'

  const inviteNote =
    flowVariant === 'cosign'
      ? waiting
        ? 'The wallet owner will grant access shortly. You can close this screen and check Multisig Wallets later.'
        : 'After you continue, the wallet owner receives your device key and completes setup.'
      : ownerCount === 0
        ? 'You can be the first owner to join with your passkey.'
        : `${ownerCount} owner${ownerCount === 1 ? ' has' : 's have'} already joined. Add your passkey to complete the owner set.`

  return (
    <FlowPage
      title="Join Multisig Wallet"
      intro={intro}
      onBack={hideBack ? undefined : onBack}
      footer={
        canReusePasskey ? (
          <>
            <OnboardingPillButton
              disabled={blocked || waiting || !selectedPasskeyAccountId}
              onClick={onJoinWithExistingPasskey}
            >
              {joinBusy
                ? 'Joining…'
                : waiting
                  ? 'Waiting for owner…'
                  : 'Join with Selected Passkey'}
            </OnboardingPillButton>
            <SecondaryPillButton disabled={blocked || waiting} onClick={onJoinWithNewPasskey}>
              Create New Device Passkey
            </SecondaryPillButton>
          </>
        ) : (
          <>
            <FlowHint centered>
              Uses this computer&apos;s fingerprint, face, or PIN — not a phone QR code.
            </FlowHint>
            <OnboardingPillButton disabled={blocked} onClick={onJoinWithNewPasskey}>
              {joinBusy ? 'Adding passkey…' : 'Create Device Passkey'}
            </OnboardingPillButton>
          </>
        )
      }
    >
      {previewLoading ? (
        <FlowEmptyCard>Loading invite…</FlowEmptyCard>
      ) : previewError ? (
        <FlowError>{previewError}</FlowError>
      ) : (
        <>
          <div className={`${FLOW_CARD_CLASS} flex flex-col gap-1 px-5 py-4`}>
            {threshold != null ? (
              <FlowDetailRow label="Threshold">
                {threshold} approval{threshold === 1 ? '' : 's'} required
              </FlowDetailRow>
            ) : null}
            <FlowDetailRow label="Owners added">{ownerCount}</FlowDetailRow>
            <FlowHint>{inviteNote}</FlowHint>
          </div>

          {canReusePasskey ? (
            <FlowSection label="Your passkey">
              <MultisigPasskeyPicker
                options={passkeyOptions ?? []}
                selectedAccountId={selectedPasskeyAccountId}
                onSelect={(id) => onSelectPasskeyAccountId?.(id)}
                disabled={joinBusy}
              />
              <FlowHint>
                Join with your selected passkey — no extra sign-in or QR code needed.
              </FlowHint>
            </FlowSection>
          ) : null}

          <MultisigMembersSection
            title="Current owners"
            members={members}
            emptyLabel="No owners on this invite yet."
          />
        </>
      )}

      {joinError ? <FlowError>{joinError}</FlowError> : null}
    </FlowPage>
  )
}
