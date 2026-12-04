import React, { useState } from 'react'

import type { MultisigDraftMember } from '@latch/types'

import {
  MultisigPasskeyPicker,
  type MultisigPasskeyOption,
} from '../../multisig/MultisigPasskeyPicker'
import { OnboardingPillButton } from '../../onboarding/components/OnboardingPillButton'
import { AddOwnerFlowModals, type AddOwnerModalStep } from './AddOwnerFlowModals'
import { ConfirmRemoveOwnerModal } from './ConfirmRemoveOwnerModal'
import { MultisigInviteShareCard } from './MultisigInviteShareCard'
import { MultisigMembersSection } from './MultisigMembersSection'
import { FlowPage } from '../../components/page/FlowPage'
import { FlowError, FlowHint, SecondaryPillButton, FlowSection } from '../../components/page/flowUi'

export function AddMultisigOwnersScreen({
  walletName,
  members,
  inviteUrl,
  inviteToken,
  youMemberId,
  passkeyAdding,
  passkeyError,
  passkeyOptions,
  selectedPasskeyAccountId,
  selectedPasskeyInOwners,
  onSelectPasskeyAccountId,
  canReusePasskey,
  addBusy,
  addError,
  refreshBusy,
  ownersLiveUpdating,
  onBack,
  onAddSelectedPasskeyOwner,
  onAddNewPasskeyOwner,
  onAddOwnerByAddress,
  onRemoveMember,
  onRefreshMembers,
  onContinue,
}: {
  walletName: string
  members: MultisigDraftMember[]
  inviteUrl: string
  inviteToken: string
  youMemberId?: string
  passkeyAdding?: boolean
  passkeyError?: string | null
  passkeyOptions?: MultisigPasskeyOption[]
  selectedPasskeyAccountId?: string
  selectedPasskeyInOwners?: boolean
  onSelectPasskeyAccountId?: (accountId: string) => void
  canReusePasskey?: boolean
  addBusy?: boolean
  addError?: string | null
  refreshBusy?: boolean
  ownersLiveUpdating?: boolean
  onBack: () => void
  onAddSelectedPasskeyOwner: () => void
  onAddNewPasskeyOwner: () => void
  onAddOwnerByAddress: (ownerName: string, address: string) => void
  onRemoveMember: (memberId: string) => void
  onRefreshMembers: () => void
  onContinue: () => void
}) {
  const [modalStep, setModalStep] = useState<AddOwnerModalStep>('none')
  const [pendingRemoveMemberId, setPendingRemoveMemberId] = useState<string | null>(null)
  const hasYourPasskey = Boolean(youMemberId)
  const busy = Boolean(passkeyAdding || addBusy)
  const canContinue = members.length >= 2 && !busy

  const handleConfirmRemoveMember = () => {
    if (!pendingRemoveMemberId) return
    onRemoveMember(pendingRemoveMemberId)
    setPendingRemoveMemberId(null)
  }

  return (
    <>
      <FlowPage
        title="Add Wallet Owners"
        intro="Add owners by passkey, address, or invite link"
        onBack={onBack}
        footer={
          <>
            {canContinue ? null : <FlowHint centered>Add at least 2 owners to continue.</FlowHint>}
            <OnboardingPillButton disabled={!canContinue} onClick={onContinue}>
              Continue
            </OnboardingPillButton>
          </>
        }
      >
        {hasYourPasskey ? null : (
          <FlowSection label="Your passkey">
            {canReusePasskey ? (
              <>
                <MultisigPasskeyPicker
                  options={passkeyOptions ?? []}
                  selectedAccountId={selectedPasskeyAccountId}
                  onSelect={(id) => onSelectPasskeyAccountId?.(id)}
                  disabled={busy}
                />
                <SecondaryPillButton
                  onClick={onAddSelectedPasskeyOwner}
                  disabled={busy || selectedPasskeyInOwners || !selectedPasskeyAccountId}
                >
                  {selectedPasskeyInOwners
                    ? 'Passkey Already Added'
                    : passkeyAdding
                      ? 'Adding Passkey…'
                      : 'Add Selected Passkey'}
                </SecondaryPillButton>
                <button
                  type="button"
                  onClick={onAddNewPasskeyOwner}
                  disabled={busy}
                  className="self-center text-[14px] font-medium leading-[22px] text-[#a09f9f] disabled:opacity-50"
                >
                  Create a new device passkey instead
                </button>
              </>
            ) : (
              <>
                <SecondaryPillButton onClick={onAddNewPasskeyOwner} disabled={busy}>
                  {passkeyAdding ? 'Adding Passkey…' : 'Create Device Passkey'}
                </SecondaryPillButton>
                <FlowHint>Creates a passkey on this computer — not a phone QR code.</FlowHint>
              </>
            )}
            {passkeyError ? <FlowError>{passkeyError}</FlowError> : null}
          </FlowSection>
        )}

        <MultisigMembersSection
          title="Owners"
          action={
            <button
              type="button"
              onClick={onRefreshMembers}
              disabled={refreshBusy || busy}
              aria-label="Refresh owner list"
              className="text-[14px] font-medium leading-[22px] text-[#a09f9f] disabled:opacity-50"
            >
              {refreshBusy ? 'Refreshing…' : 'Refresh'}
            </button>
          }
          members={members}
          youMemberId={youMemberId}
          emptyLabel="No owners added yet."
          onRemoveMember={setPendingRemoveMemberId}
        />

        <div className="flex w-full shrink-0 flex-col gap-3">
          {addError ? <FlowError>{addError}</FlowError> : null}
          <SecondaryPillButton onClick={() => setModalStep('pasteAddress')} disabled={busy}>
            Add Owner by Address
          </SecondaryPillButton>
        </div>

        <FlowSection label="Invite owners">
          <MultisigInviteShareCard inviteUrl={inviteUrl} inviteToken={inviteToken} />
          {ownersLiveUpdating ? (
            <FlowHint>
              Owner list updates automatically when someone joins via your invite link.
            </FlowHint>
          ) : null}
        </FlowSection>
      </FlowPage>

      <AddOwnerFlowModals
        step={modalStep}
        onClose={() => setModalStep('none')}
        onAddOwner={(ownerName, address) => {
          onAddOwnerByAddress(ownerName, address)
          setModalStep('none')
        }}
      />

      <ConfirmRemoveOwnerModal
        isOpen={pendingRemoveMemberId != null}
        walletName={walletName}
        onCancel={() => setPendingRemoveMemberId(null)}
        onConfirm={handleConfirmRemoveMember}
      />
    </>
  )
}
