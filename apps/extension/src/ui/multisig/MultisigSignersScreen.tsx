import React, { useEffect, useState } from 'react'

import type { NewMultisigMember } from '@latch/types'

import { BottomSheet } from '../components/page/BottomSheet'
import { FlowPage } from '../components/page/FlowPage'
import {
  FLOW_CARD_CLASS,
  FlowDetailRow,
  FlowEmptyCard,
  FlowError,
  FlowHint,
  FlowSection,
  SecondaryPillButton,
} from '../components/page/flowUi'
import { ChoicePills } from '../rules/components/ChoicePills'
import {
  SETTINGS_FIELD_CLASS,
  SETTINGS_FIELD_INPUT_CLASS,
  SettingsFormField,
} from '../screens/settings/SettingsFormField'
import { PermissionsInfoCard } from '../screens/settings/permissions/PermissionsInfoCard'
import {
  canRemoveSigner,
  delegatedMemberFromInput,
  thresholdOptions,
  type SignerMemberView,
} from './signerChanges'

const PRIMARY_PILL =
  'flex h-12 min-w-0 flex-1 items-center justify-center whitespace-nowrap rounded-[100px] bg-white px-3 py-3 text-[16px] font-medium leading-6 text-[#111] disabled:cursor-not-allowed disabled:opacity-50'

export type MultisigSignersStatus = 'loading' | 'ready' | 'error'

export interface LocalPasskeyChoice {
  accountId: string
  label: string
  keyDataHex: string
  credentialId: string
}

type Sheet =
  | { kind: 'threshold' }
  | { kind: 'add' }
  | { kind: 'remove'; member: SignerMemberView }
  | null

/**
 * Signers & threshold for a deployed multisig wallet. Every change is a proposal the other
 * signers approve; one change per proposal. No Figma frame yet: built from the redesigned
 * settings pieces like the Permissions screen.
 */
export function MultisigSignersScreen({
  status,
  threshold,
  members,
  localPasskeys,
  error,
  busy,
  onBack,
  onRetry,
  onProposeThreshold,
  onProposeAdd,
  onProposeRemove,
}: {
  status: MultisigSignersStatus
  threshold: number | null
  members: SignerMemberView[]
  localPasskeys: LocalPasskeyChoice[]
  error: string | null
  busy: boolean
  onBack: () => void
  onRetry: () => void
  onProposeThreshold: (threshold: number) => void
  onProposeAdd: (member: NewMultisigMember) => void
  onProposeRemove: (memberId: string) => void
}) {
  const [sheet, setSheet] = useState<Sheet>(null)
  const removable = threshold != null && canRemoveSigner(threshold, members.length)

  useEffect(() => {
    if (!busy && !error) setSheet(null)
    // Close the sheet once a proposal was created (busy → false without an error).
  }, [busy, error])

  return (
    <FlowPage title="Signers & threshold" onBack={onBack}>
      {status === 'loading' ? <FlowEmptyCard>Loading signers…</FlowEmptyCard> : null}

      {status === 'error' ? (
        <div className="flex w-full flex-col gap-3">
          <FlowError>{error ?? 'Could not load this wallet.'}</FlowError>
          <SecondaryPillButton onClick={onRetry}>Try again</SecondaryPillButton>
        </div>
      ) : null}

      {status === 'ready' ? (
        <>
          <PermissionsInfoCard title="Changes need approval">
            <p>
              Each change becomes a proposal the other signers approve. Adding or removing a signer
              keeps the threshold; change the threshold in its own proposal.
            </p>
          </PermissionsInfoCard>

          <div className={`${FLOW_CARD_CLASS} flex flex-col gap-1 px-5 py-3`}>
            <FlowDetailRow label="Threshold">
              {threshold != null ? `${threshold} of ${members.length}` : '—'}
            </FlowDetailRow>
          </div>

          <FlowSection label="Signers">
            {members.map((m) => (
              <div
                key={m.id}
                className={`${FLOW_CARD_CLASS} flex items-center justify-between gap-3 px-5 py-[14px]`}
              >
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-[16px] font-medium leading-6 text-white">
                    {m.label}
                    {m.isYou ? <span className="text-[#706f6f]"> · You</span> : null}
                  </span>
                  {m.detail ? (
                    <span className="truncate text-[14px] leading-[22px] text-[#706f6f]">
                      {m.detail}
                    </span>
                  ) : null}
                </span>
                <button
                  type="button"
                  className="shrink-0 text-[14px] font-medium text-[#ea471e] disabled:opacity-40"
                  disabled={busy || !removable}
                  onClick={() => setSheet({ kind: 'remove', member: m })}
                >
                  Remove
                </button>
              </div>
            ))}
          </FlowSection>

          {!removable && members.length > 0 ? (
            <FlowHint>
              Removing a signer would leave fewer signers than the threshold. Lower the threshold
              first.
            </FlowHint>
          ) : null}

          {error && !sheet ? <FlowError>{error}</FlowError> : null}

          <div className="flex w-full gap-3">
            <SecondaryPillButton
              className="!w-auto min-w-0 flex-1 !px-3"
              disabled={busy || members.length === 0}
              onClick={() => setSheet({ kind: 'threshold' })}
            >
              Change threshold
            </SecondaryPillButton>
            <SecondaryPillButton
              className="!w-auto min-w-0 flex-1 !px-3"
              disabled={busy}
              onClick={() => setSheet({ kind: 'add' })}
            >
              Add signer
            </SecondaryPillButton>
          </div>
        </>
      ) : null}

      {sheet?.kind === 'threshold' && threshold != null ? (
        <ThresholdSheet
          current={threshold}
          memberCount={members.length}
          busy={busy}
          error={error}
          onClose={() => !busy && setSheet(null)}
          onSubmit={onProposeThreshold}
        />
      ) : null}
      {sheet?.kind === 'add' ? (
        <AddSignerSheet
          localPasskeys={localPasskeys}
          busy={busy}
          error={error}
          threshold={threshold}
          memberCount={members.length}
          existing={members}
          onClose={() => !busy && setSheet(null)}
          onSubmit={onProposeAdd}
        />
      ) : null}
      {sheet?.kind === 'remove' ? (
        <BottomSheet
          isOpen
          title={`Remove ${sheet.member.label}?`}
          onClose={() => !busy && setSheet(null)}
        >
          <div className="flex w-full flex-col gap-4">
            <p className="break-words text-center text-[16px] font-normal leading-6 text-[#706f6f]">
              This creates a proposal. Once approved and executed, this key can no longer sign for
              the wallet. The threshold stays {threshold}.
            </p>
            {error ? <FlowError>{error}</FlowError> : null}
            <SheetActions
              busy={busy}
              label="Propose removal"
              onBack={() => setSheet(null)}
              onSubmit={() => onProposeRemove(sheet.member.id)}
            />
          </div>
        </BottomSheet>
      ) : null}
    </FlowPage>
  )
}

function SheetActions({
  busy,
  disabled,
  label,
  onBack,
  onSubmit,
}: {
  busy: boolean
  disabled?: boolean
  label: string
  onBack: () => void
  onSubmit: () => void
}) {
  return (
    <div className="flex w-full gap-3">
      <SecondaryPillButton
        className="!w-auto min-w-0 flex-1 !px-3"
        disabled={busy}
        onClick={onBack}
      >
        Back
      </SecondaryPillButton>
      <button type="button" className={PRIMARY_PILL} disabled={busy || disabled} onClick={onSubmit}>
        {busy ? 'Creating…' : label}
      </button>
    </div>
  )
}

function ThresholdSheet({
  current,
  memberCount,
  busy,
  error,
  onClose,
  onSubmit,
}: {
  current: number
  memberCount: number
  busy: boolean
  error: string | null
  onClose: () => void
  onSubmit: (threshold: number) => void
}) {
  const [value, setValue] = useState<string>(String(current))
  const options = thresholdOptions(memberCount).map((n) => ({
    value: String(n),
    label: `${n} of ${memberCount}`,
  }))
  const next = Number(value)
  return (
    <BottomSheet isOpen title="Change threshold" onClose={onClose}>
      <div className="flex w-full flex-col gap-4">
        <ChoicePills
          label="Signatures required"
          options={options}
          value={value}
          onChange={setValue}
        />
        {error ? <FlowError>{error}</FlowError> : null}
        <SheetActions
          busy={busy}
          disabled={next === current}
          label="Propose"
          onBack={onClose}
          onSubmit={() => onSubmit(next)}
        />
      </div>
    </BottomSheet>
  )
}

function AddSignerSheet({
  localPasskeys,
  busy,
  error,
  threshold,
  memberCount,
  existing,
  onClose,
  onSubmit,
}: {
  localPasskeys: LocalPasskeyChoice[]
  busy: boolean
  error: string | null
  threshold: number | null
  memberCount: number
  existing: SignerMemberView[]
  onClose: () => void
  onSubmit: (member: NewMultisigMember) => void
}) {
  type Source = 'address' | 'passkey'
  const [source, setSource] = useState<Source>('address')
  const [gAddress, setGAddress] = useState('')
  const [label, setLabel] = useState('')
  const [passkeyId, setPasskeyId] = useState<string | null>(localPasskeys[0]?.accountId ?? null)

  const addressCheck = delegatedMemberFromInput(gAddress, label, existing)
  const chosenPasskey = localPasskeys.find((p) => p.accountId === passkeyId)

  const submit = () => {
    if (source === 'address' && addressCheck.ok) onSubmit(addressCheck.member)
    if (source === 'passkey' && chosenPasskey) {
      onSubmit({
        memberType: 'webauthn',
        keyDataHex: chosenPasskey.keyDataHex,
        credentialId: chosenPasskey.credentialId,
        label: label.trim() || chosenPasskey.label,
      })
    }
  }

  return (
    <BottomSheet isOpen title="Add signer" onClose={onClose}>
      <div className="flex w-full flex-col gap-4">
        <ChoicePills<Source>
          label="Signer type"
          options={[
            { value: 'address', label: 'Stellar key' },
            { value: 'passkey', label: 'Passkey' },
          ]}
          value={source}
          onChange={setSource}
        />

        {source === 'address' ? (
          <SettingsFormField label="Signer address" htmlFor="signer-g">
            <div className={SETTINGS_FIELD_CLASS}>
              <input
                id="signer-g"
                type="text"
                value={gAddress}
                onChange={(e) => setGAddress(e.target.value)}
                placeholder="G…"
                autoComplete="off"
                spellCheck={false}
                className={`${SETTINGS_FIELD_INPUT_CLASS} font-mono`}
              />
            </div>
            {gAddress && !addressCheck.ok ? <FlowError>{addressCheck.error}</FlowError> : null}
          </SettingsFormField>
        ) : localPasskeys.length > 0 ? (
          <div role="radiogroup" aria-label="Passkey" className="flex w-full flex-col gap-2">
            {localPasskeys.map((p) => (
              <button
                key={p.accountId}
                type="button"
                role="radio"
                aria-checked={p.accountId === passkeyId}
                onClick={() => setPasskeyId(p.accountId)}
                className={[
                  'flex h-12 w-full items-center rounded-[40px] border border-solid bg-[#0f0f0f] px-5 text-left text-[16px] font-medium leading-6',
                  p.accountId === passkeyId
                    ? 'border-[#76b101] text-white'
                    : 'border-[#1a1a1a] text-[#706f6f]',
                ].join(' ')}
              >
                <span className="truncate">{p.label}</span>
              </button>
            ))}
          </div>
        ) : (
          <FlowHint>
            No other passkey wallet on this device. Create one first, or add a Stellar key.
          </FlowHint>
        )}

        <SettingsFormField label="Name (optional)" htmlFor="signer-label">
          <div className={SETTINGS_FIELD_CLASS}>
            <input
              id="signer-label"
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Alex"
              maxLength={40}
              autoComplete="off"
              className={SETTINGS_FIELD_INPUT_CLASS}
            />
          </div>
        </SettingsFormField>

        {threshold != null ? (
          <FlowHint>
            The threshold stays {threshold}: this wallet becomes {threshold} of {memberCount + 1}.
          </FlowHint>
        ) : null}
        {error ? <FlowError>{error}</FlowError> : null}
        <SheetActions
          busy={busy}
          disabled={source === 'address' ? !addressCheck.ok : !chosenPasskey}
          label="Propose"
          onBack={onClose}
          onSubmit={submit}
        />
      </div>
    </BottomSheet>
  )
}
