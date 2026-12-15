import React from 'react'

import { FlowPage } from '../components/page/FlowPage'
import {
  FlowEmptyCard,
  FlowError,
  FlowHint,
  FlowSection,
  SecondaryPillButton,
} from '../components/page/flowUi'
import { AddressBookAddButton } from '../screens/settings/AddressBookAddButton'
import { PermissionsInfoCard } from '../screens/settings/permissions/PermissionsInfoCard'
import { RuleRow } from './components/RuleRow'
import type { RuleGroupKey, RuleView } from './ruleDisplay'

export type AccessRulesStatus = 'loading' | 'ready' | 'verify' | 'unavailable' | 'error'

/**
 * Permissions (context rules). No Figma frame yet: built from the redesigned settings pieces
 * (FlowPage, cards, pills) so it can be restyled when a design lands.
 */
export function AccessRulesScreen({
  status,
  groups,
  error,
  notice,
  busyLabel,
  canGrant,
  isMultisig,
  pendingConfirm,
  onBack,
  onGrantAllowance,
  onOpenRule,
  onVerify,
  onRetry,
  onFinishPending,
  onManageSigners,
}: {
  status: AccessRulesStatus
  groups: { key: RuleGroupKey; label: string; rules: RuleView[] }[]
  error?: string | null
  /** Short success line after a change. */
  notice?: string | null
  busyLabel?: string | null
  canGrant: boolean
  isMultisig: boolean
  /** A change landed but its confirm has not finished. */
  pendingConfirm: boolean
  onBack: () => void
  onGrantAllowance: () => void
  onOpenRule: (ruleId: number) => void
  onVerify: () => void
  onRetry: () => void
  onFinishPending: () => void
  /** Multisig wallets: open signer / threshold changes (proposals). */
  onManageSigners?: () => void
}) {
  return (
    <FlowPage
      title="Permissions"
      onBack={onBack}
      rightAction={
        canGrant && status === 'ready' ? (
          <AddressBookAddButton onClick={onGrantAllowance} ariaLabel="Grant an allowance" />
        ) : undefined
      }
    >
      {busyLabel ? <FlowHint>{busyLabel}</FlowHint> : null}
      {notice ? (
        <p role="status" className="text-[14px] font-medium leading-[22px] text-[#8bb101]">
          {notice}
        </p>
      ) : null}

      {pendingConfirm ? (
        <PermissionsInfoCard title="Finishing a change">
          <p>A permission change went through but the list has not caught up yet.</p>
          <button
            type="button"
            className="mt-2 font-medium text-[#76b101]"
            onClick={onFinishPending}
            disabled={Boolean(busyLabel)}
          >
            Finish
          </button>
        </PermissionsInfoCard>
      ) : null}

      {status === 'loading' ? <FlowEmptyCard>Loading permissions…</FlowEmptyCard> : null}

      {status === 'verify' ? (
        <div className="flex w-full flex-col gap-3">
          <FlowEmptyCard>
            Verify with your passkey to view this wallet&apos;s permissions.
          </FlowEmptyCard>
          <SecondaryPillButton onClick={onVerify} disabled={Boolean(busyLabel)}>
            Verify with passkey
          </SecondaryPillButton>
        </div>
      ) : null}

      {status === 'unavailable' ? (
        <FlowEmptyCard>Permissions are not available yet on this network.</FlowEmptyCard>
      ) : null}

      {status === 'error' ? (
        <div className="flex w-full flex-col gap-3">
          <FlowError>{error ?? 'Could not load permissions.'}</FlowError>
          <SecondaryPillButton onClick={onRetry}>Try again</SecondaryPillButton>
        </div>
      ) : null}

      {status === 'ready' ? (
        <>
          <PermissionsInfoCard title="Keys that can act for this wallet">
            <p>
              Allowances let another key send up to a limit of one token per day, week or month.
              Sessions let a dApp call listed functions on one contract until they expire. Their
              holders pay their own network fees.
            </p>
          </PermissionsInfoCard>
          {isMultisig ? (
            <div className="flex w-full flex-col gap-3">
              <FlowHint>
                Multisig wallets change signers and thresholds through proposals. Allowances and
                sessions can&apos;t be granted here.
              </FlowHint>
              {onManageSigners ? (
                <SecondaryPillButton onClick={onManageSigners}>
                  Signers &amp; threshold
                </SecondaryPillButton>
              ) : null}
            </div>
          ) : null}
          {error ? <FlowError>{error}</FlowError> : null}
          {groups.length === 0 ? (
            <FlowEmptyCard>No rules found for this wallet.</FlowEmptyCard>
          ) : null}
          {groups.map((g) => (
            <FlowSection key={g.key} label={g.label}>
              {g.rules.map((view) => (
                <RuleRow key={view.ruleId} view={view} onOpen={() => onOpenRule(view.ruleId)} />
              ))}
            </FlowSection>
          ))}
        </>
      ) : null}
    </FlowPage>
  )
}
