import type {
  ConfirmRuleRequest,
  ConfirmRuleResponse,
  CreateAllowanceRequest,
  CreateSessionRequest,
  ExtendRuleRequest,
  ListContextRulesResponse,
  RevokeRuleRequest,
  RuleBuildResponse,
  RuleKind,
  UpdateAllowanceRequest,
} from '@latch/types'

import { latchFetch } from './client'
import { withActiveNetwork } from './withActiveNetwork'

const BASE = '/api/smart-account'

function ruleKindPath(kind: RuleKind): 'sessions' | 'allowances' {
  return kind === 'session' ? 'sessions' : 'allowances'
}

async function postJson<T>(path: string, method: string, body: object): Promise<T> {
  return await latchFetch<T>(path, {
    method,
    body: JSON.stringify(await withActiveNetwork(body)),
  })
}

/**
 * `GET /rules`. Passkey wallets always send `callerCredentialId` (proved in this session):
 * leaving it out only works today because of the delegated gap the backend may close.
 */
export async function listContextRules(args: {
  smartAccountAddress: string
  callerCredentialId?: string
}): Promise<ListContextRulesResponse> {
  const q = new URLSearchParams({ smartAccountAddress: args.smartAccountAddress })
  const caller = args.callerCredentialId?.trim()
  if (caller) q.set('callerCredentialId', caller)
  const data = await latchFetch<ListContextRulesResponse>(`${BASE}/rules?${q.toString()}`, {
    method: 'GET',
  })
  return { rules: Array.isArray(data?.rules) ? data.rules : [] }
}

export async function buildSession(req: CreateSessionRequest): Promise<RuleBuildResponse> {
  return await postJson(`${BASE}/sessions`, 'POST', req)
}

export async function buildAllowance(req: CreateAllowanceRequest): Promise<RuleBuildResponse> {
  return await postJson(`${BASE}/allowances`, 'POST', req)
}

export async function buildAllowanceLimit(
  ruleId: number,
  req: UpdateAllowanceRequest
): Promise<RuleBuildResponse> {
  return await postJson(`${BASE}/allowances/${ruleId}`, 'PUT', req)
}

export async function buildExtendRule(
  kind: RuleKind,
  ruleId: number,
  req: ExtendRuleRequest
): Promise<RuleBuildResponse> {
  return await postJson(`${BASE}/${ruleKindPath(kind)}/${ruleId}/extend`, 'POST', req)
}

/** `DELETE` with a JSON body: the admin signer and account travel in the body. */
export async function buildRevokeRule(
  kind: RuleKind,
  ruleId: number,
  req: RevokeRuleRequest
): Promise<RuleBuildResponse> {
  return await postJson(`${BASE}/${ruleKindPath(kind)}/${ruleId}`, 'DELETE', req)
}

/** Re-reads the tx from chain and re-indexes the account. Safe to retry. */
export async function confirmRuleChange(req: ConfirmRuleRequest): Promise<ConfirmRuleResponse> {
  return await postJson(`${BASE}/rules/confirm`, 'POST', req)
}
