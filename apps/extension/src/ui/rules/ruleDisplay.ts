import type { ContextRule, RulePurpose, SmartAccountBalanceRow, StoredAccount } from '@latch/types'

import {
  approxDateLabel,
  approxTimeLeft,
  formatRawAmount,
  gAddressFromKeyHex,
  periodLabel,
  sessionPolicy,
  shortAddress,
  spendingLimitPolicy,
} from './ruleFormat'

/** A token the user can grant an allowance for: catalog id, decimals and its SAC contract. */
export interface RuleAsset {
  assetId: string
  code: string
  decimals: number
  contractId: string
  iconUrl?: string | null
}

/** Catalog ids for portfolio rows, with the same fallback build-send uses. */
export function ruleAssetsFromPortfolio(rows: SmartAccountBalanceRow[]): RuleAsset[] {
  const seen = new Set<string>()
  const out: RuleAsset[] = []
  for (const row of rows) {
    const contractId = row.sacContractId?.trim()
    if (!contractId) continue
    const code = row.code.toUpperCase()
    const assetId = row.assetId ?? (code === 'XLM' && !row.issuer ? 'native' : code)
    if (seen.has(assetId)) continue
    seen.add(assetId)
    out.push({
      assetId,
      code: row.code,
      decimals: typeof row.decimals === 'number' ? row.decimals : 7,
      contractId,
      iconUrl: row.iconUrl,
    })
  }
  return out
}

export type RuleGroupKey = 'keys' | 'sendSwap' | 'sessions' | 'allowances' | 'multisig' | 'other'

export const RULE_GROUPS: { key: RuleGroupKey; label: string; purposes: RulePurpose[] }[] = [
  { key: 'allowances', label: 'Allowances', purposes: ['allowance'] },
  { key: 'sessions', label: 'Sessions', purposes: ['session'] },
  { key: 'keys', label: 'Your wallet keys', purposes: ['admin', 'backup'] },
  { key: 'sendSwap', label: 'Send & swap', purposes: ['send', 'swap'] },
  { key: 'multisig', label: 'Multisig', purposes: ['multisig'] },
  { key: 'other', label: 'Other', purposes: ['unknown'] },
]

export function groupRules(
  rules: ContextRule[]
): { key: RuleGroupKey; label: string; rules: ContextRule[] }[] {
  return RULE_GROUPS.map((g) => ({
    key: g.key,
    label: g.label,
    rules: rules
      .filter((r) => g.purposes.includes(r.purpose) || (g.key === 'other' && !isKnownPurpose(r)))
      .sort((a, b) => a.ruleId - b.ruleId),
  })).filter((g) => g.rules.length > 0)
}

function isKnownPurpose(rule: ContextRule): boolean {
  return RULE_GROUPS.some((g) => g.key !== 'other' && g.purposes.includes(rule.purpose))
}

const PURPOSE_TITLE: Record<RulePurpose, string> = {
  admin: 'Admin key',
  backup: 'Backup key',
  send: 'Send rule',
  swap: 'Swap rule',
  session: 'Session',
  allowance: 'Allowance',
  multisig: 'Multisig rule',
  unknown: 'Set up outside Latch',
}

export interface RuleSignerView {
  label: string
  isYou: boolean
}

export interface RuleView {
  ruleId: number
  purpose: RulePurpose
  title: string
  /** Token symbol, dApp origin, or shortened contract. */
  target: string | null
  /** "10 of 25 USDC per day" for allowances. */
  limitLine: string | null
  spentRaw: string | null
  limitRaw: string | null
  decimals: number | null
  asset: RuleAsset | null
  allowedFns: string[]
  expiresIn: string | null
  expiresAt: string | null
  expired: boolean
  signers: RuleSignerView[]
  manageable: boolean
}

function signerIsActive(
  signer: ContextRule['signers'][number],
  account: StoredAccount | undefined
): boolean {
  if (!account) return false
  const key = signer.keyDataHex?.toLowerCase()
  if (key && account.passkeyKeyDataHex && key === account.passkeyKeyDataHex.toLowerCase()) {
    return true
  }
  return Boolean(signer.gAddress && account.gAddress && signer.gAddress === account.gAddress)
}

function signerLabel(signer: ContextRule['signers'][number]): string {
  if (signer.gAddress) return shortAddress(signer.gAddress, 4, 4)
  const key = signer.keyDataHex ?? ''
  // A bare 32-byte ed25519 key is shown as its G-address.
  const asG = key.length === 64 ? gAddressFromKeyHex(key) : null
  if (asG) return shortAddress(asG, 4, 4)
  if (signer.kind.toLowerCase().includes('webauthn') || key.length > 64) return 'Passkey'
  return key ? shortAddress(key, 4, 4) : signer.kind
}

export function describeRule(
  rule: ContextRule,
  ctx: {
    assets: RuleAsset[]
    activeAccount?: StoredAccount
    /** dApp origin that requested a session, keyed by ruleId (when known locally). */
    originsByRuleId?: Record<number, string>
    nowMs?: number
  }
): RuleView {
  const asset = rule.scopeTarget
    ? (ctx.assets.find((a) => a.contractId === rule.scopeTarget) ?? null)
    : null
  const origin = ctx.originsByRuleId?.[rule.ruleId]
  const target =
    rule.purpose === 'session'
      ? (origin ?? (rule.scopeTarget ? shortAddress(rule.scopeTarget, 4, 4) : null))
      : asset
        ? asset.code
        : rule.scopeTarget
          ? shortAddress(rule.scopeTarget, 4, 4)
          : null

  const limit = spendingLimitPolicy(rule)?.spendingLimit
  const decimals = asset?.decimals ?? (limit ? 7 : null)
  const unit = asset?.code ?? ''
  const limitLine =
    limit && decimals != null
      ? `${formatRawAmount(limit.spentInWindowRaw, decimals)} of ${formatRawAmount(limit.limitRaw, decimals)}${unit ? ` ${unit}` : ''} ${periodLabel(limit.periodLedgers)}`
      : null

  return {
    ruleId: rule.ruleId,
    purpose: rule.purpose,
    title: PURPOSE_TITLE[rule.purpose] ?? PURPOSE_TITLE.unknown,
    target,
    limitLine,
    spentRaw: limit?.spentInWindowRaw ?? null,
    limitRaw: limit?.limitRaw ?? null,
    decimals,
    asset,
    allowedFns: sessionPolicy(rule)?.allowedFns ?? [],
    expiresIn: rule.expired ? 'expired' : approxTimeLeft(rule.expiresAtEstimate, ctx.nowMs),
    expiresAt: approxDateLabel(rule.expiresAtEstimate),
    expired: rule.expired,
    signers: rule.signers.map((s) => ({
      label: signerIsActive(s, ctx.activeAccount) ? 'You' : signerLabel(s),
      isYou: signerIsActive(s, ctx.activeAccount),
    })),
    manageable:
      (rule.purpose === 'session' || rule.purpose === 'allowance') &&
      ctx.activeAccount?.mode !== 'multisig',
  }
}
