/**
 * Context rules: sessions, allowances and the rule list (`/api/smart-account/*`, latch-api a943f0c+).
 *
 * The backend builds every transaction; the extension is the owner side only. It never holds a
 * session or allowance private key: it receives a public key, builds through the API, signs with
 * the owner's key, submits, and confirms. See `context-rules-web-extension-guide.md`.
 */

import type { BuildSendTxResponse, Network } from './index'

export type RulePurpose =
  | 'admin'
  | 'backup'
  | 'send'
  | 'swap'
  | 'session'
  | 'allowance'
  | 'multisig'
  | 'unknown'

export type RuleScopeKind = 'default' | 'call_contract' | 'create_contract'

export interface RuleSigner {
  kind: string
  verifierAddress?: string
  keyDataHex?: string
  gAddress?: string
  signerId?: number
}

export interface RuleSpendingLimit {
  /** i128 in the token's smallest unit, as a decimal string. */
  limitRaw: string
  periodLedgers: number
  spentInWindowRaw: string
}

export interface RulePolicy {
  kind: 'threshold' | 'weighted_threshold' | 'session' | 'spending_limit' | 'unknown'
  address: string
  policyId: number
  threshold?: number
  allowedFns?: string[]
  spendingLimit?: RuleSpendingLimit
}

export interface ContextRule {
  ruleId: number
  name: string
  purpose: RulePurpose
  scopeKind: RuleScopeKind
  /** Contract the rule is scoped to (a token for allowances, a dApp contract for sessions). */
  scopeTarget: string | null
  signers: RuleSigner[]
  policies: RulePolicy[]
  validUntilLedger: number | null
  /** RFC 3339, approximate: always show as "about". */
  expiresAtEstimate: string | null
  expired: boolean
}

export interface ListContextRulesResponse {
  rules: ContextRule[]
}

/** The owner key that signs a change. Built from the active `StoredAccount`. */
export type AdminSignerBlock =
  | { signerType: 'passkey'; keyDataHex: string; callerCredentialId: string }
  | { signerType: 'delegated'; gAddress: string }

export type RuleKind = 'session' | 'allowance'

export type AllowancePeriod = 'day' | 'week' | 'month'

interface RuleRequestBase {
  smartAccountAddress: string
  network?: Network
}

export type CreateSessionRequest = AdminSignerBlock &
  RuleRequestBase & {
    targetContract: string
    sessionPublicKeyHex: string
    allowedFns: string[]
    durationSeconds: number
  }

export type CreateAllowanceRequest = AdminSignerBlock &
  RuleRequestBase & {
    /** Asset catalog id, never a token address. */
    assetId: string
    spenderPublicKeyHex: string
    /** Decimal string in display units ("100.50"). Never a float. */
    limit: string
    period: AllowancePeriod
    durationSeconds: number
  }

export type UpdateAllowanceRequest = AdminSignerBlock & RuleRequestBase & { limit: string }

export type ExtendRuleRequest = AdminSignerBlock & RuleRequestBase & { durationSeconds: number }

export type RevokeRuleRequest = AdminSignerBlock & RuleRequestBase

/** The same rule already exists: nothing to sign. */
export interface RuleAlreadyConfiguredResponse {
  alreadyConfigured: true
  ruleId: number
  ruleValidUntil: number | null
  /** Existing expiry is more than an hour from what was asked: offer "Extend instead". */
  expiryDiffers: boolean
}

/** A transaction for the owner to sign. `ruleId` is not final on create: use confirm's. */
export type RuleBuildTxResponse = BuildSendTxResponse & {
  alreadyConfigured?: false
  ruleValidUntil: number | null
}

export type RuleBuildResponse = RuleAlreadyConfiguredResponse | RuleBuildTxResponse

export interface ConfirmRuleRequest {
  smartAccountAddress: string
  txHash: string
  /** Required for passkey wallets (proved in this session). */
  callerCredentialId?: string
  network?: Network
}

export interface ConfirmRuleResponse {
  confirmed: boolean
  function: string
  ruleId: number
}

// ---- Background messages ----

export interface RulesListRequest {
  smartAccountAddress?: string
}

export interface RulesListResponse {
  smartAccountAddress: string
  rules: ContextRule[]
  /** Session rules this install granted to a dApp, by rule id (origin shown in the list). */
  sessionGrants?: { ruleId: number; origin: string }[]
}

/** A session a dApp got through `requestSession`, remembered locally per network. */
export interface DappSessionGrantRecord {
  origin: string
  ruleId: number
  smartAccountAddress: string
  targetContract: string
  allowedFns: string[]
  /** Approximate expiry, ms since epoch. */
  expiresAt: number
  createdAt: number
}

/** One owner-side change, in the extension's own terms. */
export type RuleOp =
  | {
      kind: 'session_create'
      targetContract: string
      /** G-address or 64-hex ed25519 key; converted to hex in the background. */
      sessionPublicKey: string
      allowedFns: string[]
      durationSeconds: number
    }
  | {
      kind: 'allowance_create'
      assetId: string
      /** G-address or 64-hex ed25519 key; converted to hex in the background. */
      spenderPublicKey: string
      limit: string
      period: AllowancePeriod
      durationSeconds: number
    }
  | { kind: 'allowance_limit'; ruleId: number; limit: string }
  | { kind: 'extend'; ruleKind: RuleKind; ruleId: number; durationSeconds: number }
  | { kind: 'revoke'; ruleKind: RuleKind; ruleId: number }

export interface ExecuteRuleChangeRequest {
  op: RuleOp
  smartAccountAddress?: string
  /** Popup records the outcome for a reopened popup; the side panel reads the response. */
  surface?: 'popup' | 'sidepanel'
}

export interface ExecuteRuleChangeResponse {
  /** From the confirm response on a change; the existing rule on `alreadyConfigured`. */
  ruleId: number
  function?: string
  alreadyConfigured?: boolean
  expiryDiffers?: boolean
  txHash?: string
  /** Expiry ledger the build set (or the existing rule's, on `alreadyConfigured`). */
  validUntilLedger?: number | null
}

/** A change that landed on chain but whose confirm has not finished yet. */
export interface PendingRuleConfirm {
  smartAccountAddress: string
  txHash: string
  op: RuleOp
  createdAt: number
}

export interface RuleResumeConfirmRequest {
  smartAccountAddress?: string
  surface?: 'popup' | 'sidepanel'
}

export interface RuleResumeConfirmResponse {
  /** False when there was nothing pending for this account. */
  resumed: boolean
  result?: ExecuteRuleChangeResponse
  op?: RuleOp
}
