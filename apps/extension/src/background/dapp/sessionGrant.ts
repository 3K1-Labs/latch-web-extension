/**
 * dApp session requests (`window.latch.requestSession`, context-rules guide Phase E).
 *
 * The dApp sends a public key; the user reviews origin, contract, functions and expiry; the
 * background builds, signs (owner key), submits and confirms the session rule through
 * `executeRuleChange`. The extension never sees the session's private key. The dApp signs its own
 * calls with `context_rule_ids = [ruleId]` and pays its own fees.
 */

import type {
  DappSessionGrant,
  ExecuteRuleChangeResponse,
  RequestSessionParams,
  RequestSessionResponse,
  RuleOp,
  StoredAccount,
} from '@latch/types'

import { BackendError } from '../api/client'
import { executeRuleChange } from '../rules/executeRuleChange'
import {
  getAccounts,
  getDappPermissions,
  getDappSessionGrants,
  removeDappSessionGrant,
  updateDappSessionGrantExpiry,
  upsertDappSessionGrant,
} from '../storage'
import {
  closeApprovalWindowForOrigin,
  enqueueDappApproval,
  resolveDappRequestDecision,
} from './approvalSession'
import { getDappRequest, markDappRequestSigning, upsertDappRequest } from './requestState'

export function contextRulesFeatureEnabled(): boolean {
  const raw = process.env.PLASMO_PUBLIC_CONTEXT_RULES_ENABLED as string | undefined
  return typeof raw === 'string' && ['1', 'true', 'yes', 'on'].includes(raw.trim().toLowerCase())
}

async function activeAccount(): Promise<StoredAccount | undefined> {
  const { accounts, activeAccountId } = await getAccounts()
  return accounts.find((a) => a.id === activeAccountId) ?? accounts[0]
}

async function accountByAddress(address: string): Promise<StoredAccount | undefined> {
  const { accounts } = await getAccounts()
  return accounts.find((a) => a.smartAccountAddress === address)
}

function assertCanGrantSessions(account: StoredAccount | undefined): StoredAccount {
  if (!account?.smartAccountAddress) {
    throw new BackendError('No active account', { status: 400, code: 'no_account' })
  }
  if (account.mode === 'multisig' || account.multisigThreshold != null) {
    throw new BackendError("This wallet can't grant sessions (multisig wallets use proposals).", {
      status: 400,
      code: 'not_supported',
    })
  }
  return account
}

async function assertConnected(origin: string): Promise<void> {
  const allowed = await getDappPermissions(origin)
  if (!allowed.includes('getPublicKey')) {
    throw new BackendError('Site not connected — call getPublicKey first', {
      status: 403,
      code: 'not_connected',
    })
  }
}

function assertFeatureEnabled(): void {
  if (!contextRulesFeatureEnabled()) {
    throw new BackendError('Sessions are not available in this version of Latch', {
      status: 400,
      code: 'unsupported_method',
    })
  }
}

/** `DAPP_REQUEST_SESSION`: validate the site and account, then queue the approval. */
export async function enqueueDappSessionRequest(
  origin: string,
  request: RequestSessionParams
): Promise<{ requestId: string; status: 'awaiting_user' }> {
  assertFeatureEnabled()
  await assertConnected(origin)
  const account = assertCanGrantSessions(await activeAccount())
  if (request.targetContract === account.smartAccountAddress) {
    throw new BackendError("A session can't target the wallet itself.", {
      status: 400,
      code: 'target_not_allowed',
    })
  }
  const { requestId } = await enqueueDappApproval({
    origin,
    kind: 'sessionGrant',
    sessionRequest: request,
    sessionAccountAddress: account.smartAccountAddress,
  })
  return { requestId, status: 'awaiting_user' }
}

function sessionOp(request: RequestSessionParams): RuleOp {
  return {
    kind: 'session_create',
    targetContract: request.targetContract,
    sessionPublicKey: request.sessionPublicKey,
    allowedFns: request.allowedFns,
    durationSeconds: request.durationSeconds,
  }
}

/** Approximate expiry in ms. An existing rule keeps its own expiry, which may differ. */
function validUntilEstimate(request: RequestSessionParams, now: number): number {
  return now + request.durationSeconds * 1000
}

/**
 * `DAPP_APPROVE_SESSION`: the user approved. Signs the session rule for the stored request (never
 * a copy sent by the popup). On success the request settles `approved` with the rule id. On
 * failure it goes back to `awaiting_user`, so the user can retry (a cancelled passkey prompt
 * re-signs the cached build) or reject.
 */
export async function approveDappSessionRequest(
  requestId: string,
  deps: {
    now?: () => number
    execute?: typeof executeRuleChange
  } = {}
): Promise<RequestSessionResponse> {
  const now = deps.now ?? Date.now
  const execute = deps.execute ?? executeRuleChange
  const record = await getDappRequest(requestId)
  if (!record || record.kind !== 'sessionGrant' || !record.sessionRequest) {
    throw new BackendError('This session request is no longer available.', {
      status: 404,
      code: 'not_found',
    })
  }
  if (record.status !== 'awaiting_user') {
    throw new BackendError('This session request was already handled.', {
      status: 409,
      code: 'already_handled',
    })
  }
  const address = record.sessionAccountAddress
  const account = assertCanGrantSessions(address ? await accountByAddress(address) : undefined)
  const request = record.sessionRequest

  await markDappRequestSigning(requestId)
  let result: ExecuteRuleChangeResponse
  try {
    result = await execute(sessionOp(request), { activeAccount: account })
  } catch (e) {
    // Back to the review so the user can retry or reject. The request's TTL still applies.
    const current = await getDappRequest(requestId)
    if (current?.status === 'signing') await upsertDappRequest(current, 'awaiting_user')
    throw e
  }

  const response: RequestSessionResponse = {
    ruleId: result.ruleId,
    validUntilLedger: result.validUntilLedger ?? null,
    smartAccountAddress: account.smartAccountAddress,
    ...(result.alreadyConfigured ? { alreadyConfigured: true } : {}),
  }

  await upsertDappSessionGrant({
    origin: record.origin,
    ruleId: result.ruleId,
    smartAccountAddress: account.smartAccountAddress,
    targetContract: request.targetContract,
    allowedFns: request.allowedFns,
    expiresAt: validUntilEstimate(request, now()),
    createdAt: now(),
  })

  await resolveDappRequestDecision({ requestId, approved: true, sessionResult: response })
  await closeApprovalWindowForOrigin(record.origin)
  return response
}

/** `DAPP_GET_SESSIONS`: this origin's sessions on the active network (remembered locally). */
export async function dappSessionsForOrigin(origin: string): Promise<DappSessionGrant[]> {
  assertFeatureEnabled()
  await assertConnected(origin)
  const grants = await getDappSessionGrants()
  return grants
    .filter((g) => g.origin === origin)
    .map((g) => ({
      ruleId: g.ruleId,
      smartAccountAddress: g.smartAccountAddress,
      targetContract: g.targetContract,
      allowedFns: g.allowedFns,
      expiresAtEstimate: new Date(g.expiresAt).toISOString(),
    }))
}

/** Keep the local grant list in step after the owner extends or revokes a session rule. */
export async function noteSessionRuleChange(
  smartAccountAddress: string,
  op: RuleOp,
  now = Date.now()
): Promise<void> {
  if (op.kind === 'revoke' && op.ruleKind === 'session') {
    await removeDappSessionGrant(smartAccountAddress, op.ruleId)
  } else if (op.kind === 'extend' && op.ruleKind === 'session') {
    await updateDappSessionGrantExpiry(
      smartAccountAddress,
      op.ruleId,
      now + op.durationSeconds * 1000
    )
  }
}

/** Origins that were granted each session rule on this account (for the Permissions list). */
export async function sessionGrantOrigins(
  smartAccountAddress: string
): Promise<{ ruleId: number; origin: string }[]> {
  const grants = await getDappSessionGrants()
  return grants
    .filter((g) => g.smartAccountAddress === smartAccountAddress)
    .map((g) => ({ ruleId: g.ruleId, origin: g.origin }))
}
