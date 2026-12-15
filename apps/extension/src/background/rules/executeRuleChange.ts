import type {
  ExecuteRuleChangeResponse,
  RuleBuildResponse,
  RuleBuildTxResponse,
  RuleOp,
  StoredAccount,
  SubmitTxResponse,
} from '@latch/types'

import {
  BackendError,
  buildAllowance,
  buildAllowanceLimit,
  buildExtendRule,
  buildRevokeRule,
  buildSession,
  confirmRuleChange,
} from '../backend'
import { confirmWithSettlementRetry } from '../signers/confirmRetry'
import { clearPendingRuleConfirm, getPendingRuleConfirm, setPendingRuleConfirm } from '../storage'
import { signAndSubmitBuiltTxInBackground } from '../tx/signBuiltTx'
import { ed25519PublicKeyHex } from '../../ui/rules/ruleFormat'
import { adminSignerFor, callerCredentialIdFor } from './adminSigner'

/**
 * A create build holds a server-side lock for 5 minutes; its auth entry stays valid for about
 * that long. Within this window a retry signs the same build instead of building again.
 */
export const CACHED_CREATE_BUILD_TTL_MS = 4 * 60 * 1000

type CachedBuild = { build: RuleBuildTxResponse; at: number }

/** Unsigned create builds, keyed like the server's lock (account + kind + target + key). */
const createBuildCache = new Map<string, CachedBuild>()

/** One rule change at a time per account: a double click can't build twice. */
const inflightByAccount = new Map<string, Promise<unknown>>()

export function __resetRuleChangeStateForTests(): void {
  createBuildCache.clear()
  inflightByAccount.clear()
}

function errCode(e: unknown): { status?: number; code?: string } {
  return e instanceof BackendError ? { status: e.status, code: e.code } : {}
}

function isRuleIndexFailed(e: unknown): boolean {
  return errCode(e).code === 'rule_index_failed'
}

function transactionHashOf(data: SubmitTxResponse | undefined): string | undefined {
  if (!data) return undefined
  if (typeof data.transactionHash === 'string' && data.transactionHash) return data.transactionHash
  if (typeof data.hash === 'string' && data.hash) return data.hash
  return undefined
}

function keyHexOrThrow(input: string, what: string): string {
  const hex = ed25519PublicKeyHex(input)
  if (!hex) {
    throw new BackendError(`${what} must be a Stellar G-address or a 64-character hex key.`, {
      status: 400,
      code: 'validation_error',
    })
  }
  return hex
}

/** The server's `rule-intent` lock key, for create ops only. */
function createCacheKey(account: StoredAccount, op: RuleOp): string | null {
  if (op.kind === 'session_create') {
    const key = ed25519PublicKeyHex(op.sessionPublicKey) ?? op.sessionPublicKey
    return `${account.smartAccountAddress}|session|${op.targetContract}|${key}`
  }
  if (op.kind === 'allowance_create') {
    const key = ed25519PublicKeyHex(op.spenderPublicKey) ?? op.spenderPublicKey
    return `${account.smartAccountAddress}|allowance|${op.assetId}|${key}`
  }
  return null
}

async function buildFor(account: StoredAccount, op: RuleOp): Promise<RuleBuildResponse> {
  const signer = adminSignerFor(account)
  const smartAccountAddress = account.smartAccountAddress
  switch (op.kind) {
    case 'session_create':
      return await buildSession({
        ...signer,
        smartAccountAddress,
        targetContract: op.targetContract.trim(),
        sessionPublicKeyHex: keyHexOrThrow(op.sessionPublicKey, 'The session key'),
        allowedFns: op.allowedFns,
        durationSeconds: op.durationSeconds,
      })
    case 'allowance_create':
      return await buildAllowance({
        ...signer,
        smartAccountAddress,
        assetId: op.assetId,
        spenderPublicKeyHex: keyHexOrThrow(op.spenderPublicKey, 'The spender key'),
        limit: op.limit,
        period: op.period,
        durationSeconds: op.durationSeconds,
      })
    case 'allowance_limit':
      return await buildAllowanceLimit(op.ruleId, {
        ...signer,
        smartAccountAddress,
        limit: op.limit,
      })
    case 'extend':
      return await buildExtendRule(op.ruleKind, op.ruleId, {
        ...signer,
        smartAccountAddress,
        durationSeconds: op.durationSeconds,
      })
    case 'revoke':
      return await buildRevokeRule(op.ruleKind, op.ruleId, { ...signer, smartAccountAddress })
  }
}

/** Confirm (with settlement + re-index retries), then drop the pending record. */
async function runConfirm(
  account: StoredAccount,
  txHash: string
): Promise<ExecuteRuleChangeResponse> {
  const confirmed = await confirmWithSettlementRetry(
    () =>
      confirmRuleChange({
        smartAccountAddress: account.smartAccountAddress,
        txHash,
        callerCredentialId: callerCredentialIdFor(account),
      }),
    { alsoRetry: isRuleIndexFailed }
  )
  await clearPendingRuleConfirm(account.smartAccountAddress)
  return { ruleId: confirmed.ruleId, function: confirmed.function, txHash }
}

async function withAccountLock<T>(account: StoredAccount, run: () => Promise<T>): Promise<T> {
  const key = account.smartAccountAddress
  if (inflightByAccount.has(key)) {
    throw new BackendError('Another permission change is still in progress for this wallet.', {
      status: 409,
      code: 'rule_change_in_progress',
    })
  }
  const p = run()
  inflightByAccount.set(key, p)
  try {
    return await p
  } finally {
    inflightByAccount.delete(key)
  }
}

/**
 * Owner-side rule change: build → sign with the owner key → submit (Latch pays) → confirm.
 *
 * - `alreadyConfigured`: nothing is signed; the UI may offer "Extend instead" on `expiryDiffers`.
 * - Create builds are cached unsigned so a cancelled passkey prompt can retry without hitting
 *   the server's 5-minute `rule_change_pending` lock.
 * - The `ruleId` returned comes from confirm, never from the create build.
 * - A change that landed but failed to confirm stays pending; `resumeRuleConfirm` finishes it.
 */
export async function executeRuleChange(
  op: RuleOp,
  ctx: { activeAccount: StoredAccount; now?: () => number }
): Promise<ExecuteRuleChangeResponse> {
  const account = ctx.activeAccount
  const now = ctx.now ?? Date.now
  // Throws for multisig / incomplete accounts before any request.
  adminSignerFor(account)

  return await withAccountLock(account, async () => {
    const cacheKey = createCacheKey(account, op)
    let build: RuleBuildTxResponse
    const cached = cacheKey ? createBuildCache.get(cacheKey) : undefined
    if (cached && now() - cached.at < CACHED_CREATE_BUILD_TTL_MS) {
      build = cached.build
    } else {
      if (cacheKey) createBuildCache.delete(cacheKey)
      let res: RuleBuildResponse
      try {
        res = await buildFor(account, op)
      } catch (e) {
        if (errCode(e).code === 'rule_change_pending') {
          throw new BackendError('This permission was just prepared. Try again in a few minutes.', {
            status: 409,
            code: 'rule_change_pending',
          })
        }
        throw e
      }
      if (res.alreadyConfigured === true) {
        return {
          ruleId: res.ruleId,
          alreadyConfigured: true,
          expiryDiffers: res.expiryDiffers === true,
          validUntilLedger: res.ruleValidUntil ?? null,
        }
      }
      build = res
      if (cacheKey) createBuildCache.set(cacheKey, { build, at: now() })
    }

    let submitted: SubmitTxResponse
    try {
      submitted = await signAndSubmitBuiltTxInBackground({ build, activeAccount: account })
    } catch (e) {
      const { code } = errCode(e)
      if (code === 'rules_changed' && cacheKey) createBuildCache.delete(cacheKey)
      if (code === 'key_must_pay_own_fees') {
        console.error(
          '[latch:rules] key_must_pay_own_fees on an owner change: a session or allowance key signed a tx sent through Latch',
          { op: op.kind, account: account.smartAccountAddress }
        )
      }
      throw e
    }
    if (cacheKey) createBuildCache.delete(cacheKey)

    const txHash = transactionHashOf(submitted)
    if (!txHash) {
      throw new BackendError(
        'The change was submitted but returned no transaction hash, so it could not be confirmed.',
        { code: 'rule_confirm_missing_hash' }
      )
    }

    await setPendingRuleConfirm({
      smartAccountAddress: account.smartAccountAddress,
      txHash,
      op,
      createdAt: now(),
    })
    const confirmed = await runConfirm(account, txHash)
    return { ...confirmed, validUntilLedger: build.ruleValidUntil ?? null }
  })
}

/** Finish a change that landed but whose confirm did not complete (popup closed, index failed). */
export async function resumeRuleConfirm(
  account: StoredAccount
): Promise<{ resumed: boolean; result?: ExecuteRuleChangeResponse; op?: RuleOp }> {
  const pending = await getPendingRuleConfirm(account.smartAccountAddress)
  if (!pending) return { resumed: false }
  const result = await runConfirm(account, pending.txHash)
  return { resumed: true, result, op: pending.op }
}
