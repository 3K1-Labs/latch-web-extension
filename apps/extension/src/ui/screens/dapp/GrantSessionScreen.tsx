import React from 'react'

import type { RequestSessionParams } from '@latch/types'

import { OnboardingPillButton } from '../../onboarding/components/OnboardingPillButton'
import { FlowPage } from '../../components/page/FlowPage'
import { FLOW_CARD_CLASS, FlowDetailRow, FlowError, FlowHint } from '../../components/page/flowUi'
import { PermissionsInfoCard } from '../settings/permissions/PermissionsInfoCard'
import { approxDateLabel, shortAddress } from '../../rules/ruleFormat'

function hostnameFromOrigin(origin: string): string {
  try {
    return new URL(origin).hostname
  } catch {
    return origin
  }
}

function durationLabel(seconds: number): string {
  const hours = seconds / 3600
  if (hours < 1) return `${Math.round(seconds / 60)} minutes`
  if (hours < 48) return `${Math.round(hours)} hour${Math.round(hours) === 1 ? '' : 's'}`
  const days = Math.round(hours / 24)
  return `${days} days`
}

/**
 * A site asks for a session (`window.latch.requestSession`). Shows who asks, which contract, every
 * function by name, and an approximate expiry. Approve signs a session rule with the owner key.
 */
export function GrantSessionScreen({
  origin,
  request,
  smartAccountAddress,
  knownContract,
  busy,
  progressLabel,
  error,
  nowMs = Date.now(),
  onApprove,
  onReject,
}: {
  origin: string
  request: RequestSessionParams
  smartAccountAddress: string
  /** False flags the contract as unknown (not on a known-dApp list). */
  knownContract: boolean
  busy: boolean
  progressLabel?: string | null
  error?: string | null
  nowMs?: number
  onApprove: () => void
  onReject: () => void
}) {
  const hostname = hostnameFromOrigin(origin)
  const expiresIso = new Date(nowMs + request.durationSeconds * 1000).toISOString()

  return (
    <FlowPage
      title="Grant session"
      intro={`${hostname} wants a session key for your wallet`}
      footer={
        <>
          <OnboardingPillButton disabled={busy} onClick={onApprove}>
            {busy ? (progressLabel ?? 'Granting…') : 'Approve'}
          </OnboardingPillButton>
          <OnboardingPillButton
            variant="text"
            className="!text-white"
            disabled={busy}
            onClick={onReject}
          >
            Reject
          </OnboardingPillButton>
        </>
      }
    >
      <div className={`${FLOW_CARD_CLASS} flex flex-col gap-1 px-5 py-3`}>
        <FlowDetailRow label="Site">
          <span className="min-w-0 break-all" title={origin}>
            {origin}
          </span>
        </FlowDetailRow>
        <FlowDetailRow label="Wallet">
          <span className="font-mono" title={smartAccountAddress}>
            {shortAddress(smartAccountAddress, 6, 6)}
          </span>
        </FlowDetailRow>
        <FlowDetailRow label="Contract">
          <span className="font-mono" title={request.targetContract}>
            {shortAddress(request.targetContract, 6, 6)}
          </span>
        </FlowDetailRow>
        <FlowDetailRow label="Session key">
          <span className="font-mono" title={request.sessionPublicKey}>
            {shortAddress(request.sessionPublicKey, 6, 6)}
          </span>
        </FlowDetailRow>
        <FlowDetailRow label="Lasts">{durationLabel(request.durationSeconds)}</FlowDetailRow>
        <FlowDetailRow label="Expires">{approxDateLabel(expiresIso) ?? '—'}</FlowDetailRow>
      </div>

      {!knownContract ? (
        <FlowError>
          Latch doesn&apos;t recognise this contract. Only approve if you trust {hostname}.
        </FlowError>
      ) : null}

      <PermissionsInfoCard title="It can call only these functions">
        <ul className="flex flex-col gap-1">
          {request.allowedFns.map((fn) => (
            <li key={fn} className="break-all font-mono text-white">
              {fn}
            </li>
          ))}
        </ul>
      </PermissionsInfoCard>

      <FlowHint>
        This site holds the key and pays its own network fees. The key can call only the functions
        above, on this contract, until it expires. You can revoke it in Settings › Permissions.
      </FlowHint>

      {error ? <FlowError>{error}</FlowError> : null}
    </FlowPage>
  )
}
