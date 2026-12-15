import type {
  CreateMultisigProposalRequest,
  MultisigAccountMember,
  NewMultisigMember,
  StoredAccount,
} from '@latch/types'

import { isValidStellarGAddress } from '../lib/sendAddress'
import { shortAddress } from '../rules/ruleFormat'

/**
 * Multisig signer / threshold changes (context-rules guide Phase F). Each is one proposal:
 * adding or removing a signer keeps the threshold, changing the threshold keeps the signers.
 */

export interface SignerMemberView {
  id: string
  label: string
  kind: 'passkey' | 'key'
  detail: string | null
  gAddress: string | null
  isYou: boolean
}

function normHex(hex: string | undefined): string {
  return (hex ?? '').trim().toLowerCase().replace(/^0x/, '')
}

function isPasskeyMember(m: MultisigAccountMember): boolean {
  const t = (m.memberType ?? m.type ?? '').toLowerCase()
  return t === 'webauthn' || t === 'passkey'
}

export function memberViews(
  members: MultisigAccountMember[],
  myMemberId: string | undefined
): SignerMemberView[] {
  return members.map((m, i) => {
    const passkey = isPasskeyMember(m)
    const g = m.gAddress?.trim() || null
    const label = m.label?.trim() || (passkey ? `Passkey ${i + 1}` : g ? shortAddress(g) : 'Signer')
    return {
      id: m.id,
      label,
      kind: passkey ? 'passkey' : 'key',
      detail: g ? shortAddress(g, 6, 6) : passkey ? 'Passkey' : null,
      gAddress: g,
      isYou: Boolean(myMemberId && m.id === myMemberId),
    }
  })
}

/** Removing one signer must leave at least `threshold` signers ("Lower the threshold first"). */
export function canRemoveSigner(threshold: number, memberCount: number): boolean {
  return memberCount - 1 >= threshold && memberCount > 1
}

/** Threshold choices: 1 … number of signers. */
export function thresholdOptions(memberCount: number): number[] {
  return Array.from({ length: Math.max(0, memberCount) }, (_, i) => i + 1)
}

/** Passkeys saved on this install that aren't already signers of the wallet. */
export function localPasskeyCandidates(
  accounts: StoredAccount[],
  members: MultisigAccountMember[]
): { accountId: string; label: string; keyDataHex: string; credentialId: string }[] {
  const takenKeys = new Set(members.map((m) => normHex(m.keyDataHex)).filter(Boolean))
  const takenCreds = new Set(members.map((m) => m.credentialId?.trim()).filter(Boolean))
  const seen = new Set<string>()
  const out: { accountId: string; label: string; keyDataHex: string; credentialId: string }[] = []
  for (const a of accounts) {
    if (a.mode !== 'passkey') continue
    const key = normHex(a.passkeyKeyDataHex)
    const cred = a.passkeyCredentialId?.trim()
    if (!key || !cred || takenKeys.has(key) || takenCreds.has(cred) || seen.has(key)) continue
    seen.add(key)
    out.push({ accountId: a.id, label: a.label || 'Passkey', keyDataHex: key, credentialId: cred })
  }
  return out
}

export function setThresholdRequest(
  smartAccountAddress: string,
  threshold: number
): CreateMultisigProposalRequest {
  return { smartAccountAddress, operationKind: 'set_threshold', threshold }
}

export function addSignerRequest(
  smartAccountAddress: string,
  newMember: NewMultisigMember
): CreateMultisigProposalRequest {
  return { smartAccountAddress, operationKind: 'add_signer', newMember }
}

export function removeSignerRequest(
  smartAccountAddress: string,
  memberId: string
): CreateMultisigProposalRequest {
  return { smartAccountAddress, operationKind: 'remove_signer', memberId }
}

/** A pasted G-address becomes a delegated member. Returns an error string when invalid. */
export function delegatedMemberFromInput(
  gAddress: string,
  label: string,
  members: { gAddress?: string | null }[]
): { ok: true; member: NewMultisigMember } | { ok: false; error: string } {
  const g = gAddress.trim()
  if (!isValidStellarGAddress(g)) return { ok: false, error: 'Enter a valid G… address.' }
  if (members.some((m) => m.gAddress?.trim() === g)) {
    return { ok: false, error: 'This key is already a signer.' }
  }
  const trimmedLabel = label.trim()
  return {
    ok: true,
    member: {
      memberType: 'delegated',
      gAddress: g,
      ...(trimmedLabel ? { label: trimmedLabel } : {}),
    },
  }
}

/** User-facing copy for proposal-creation failures on signer changes. */
export function signerChangeErrorMessage(err: { code?: string; message?: string } | undefined) {
  const code = err?.code
  if (code === 'policy_not_available') {
    return "Signer and threshold changes aren't available yet on this network."
  }
  if (code === 'NO_CONTEXT_RULE') {
    return 'This wallet has no rule that can make this change (its threshold rule is missing or expiring).'
  }
  const message = (err?.message ?? '')
    .replace(/^invalid multisig signer or threshold change:\s*/i, '')
    .trim()
  if (!message) return 'Could not create the proposal.'
  return message.charAt(0).toUpperCase() + message.slice(1)
}
