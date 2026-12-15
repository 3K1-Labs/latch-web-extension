import type {
  BackgroundMessage,
  ExecuteRuleChangeRequest,
  RuleResumeConfirmRequest,
  RulesListRequest,
  StoredAccount,
} from '@latch/types'

import { listContextRules } from '../backend'
import { finishOutcome } from '../confirm/finishOutcome'
import { type OkFn, toSerializableError } from '../messageResponse'
import { getAccounts } from '../storage'
import { ruleErrorMessage } from '../../ui/rules/ruleErrors'
import { callerCredentialIdFor } from './adminSigner'
import { executeRuleChange, resumeRuleConfirm } from './executeRuleChange'
import { noteSessionRuleChange, sessionGrantOrigins } from '../dapp/sessionGrant'

/** Mock data from the pre-context-rules Permissions screen. */
const LEGACY_SESSION_KEYS_STORAGE_KEY = 'latch.sessionKeys'

/** The account a rules message targets: an explicit address, else the active account. */
async function resolveRulesAccount(smartAccountAddress?: string): Promise<StoredAccount> {
  const { accounts, activeAccountId } = await getAccounts()
  const wanted = smartAccountAddress?.trim()
  const account = wanted
    ? accounts.find((a) => a.smartAccountAddress === wanted)
    : accounts.find((a) => a.id === activeAccountId)
  if (!account?.smartAccountAddress) throw new Error('Account not found.')
  return account
}

/** Returns true if the message type was handled. */
export async function tryHandleRulesMessage(
  message: BackgroundMessage,
  sendResponse: (response: unknown) => void,
  ok: OkFn
): Promise<boolean> {
  switch (message.type) {
    case 'RULES_LIST': {
      const req = (message.payload ?? {}) as RulesListRequest
      const account = await resolveRulesAccount(req.smartAccountAddress)
      // The old Permissions mock kept fake session keys here; the server list replaces it.
      void chrome.storage.local.remove(LEGACY_SESSION_KEYS_STORAGE_KEY).catch(() => {})
      const data = await listContextRules({
        smartAccountAddress: account.smartAccountAddress,
        callerCredentialId: callerCredentialIdFor(account),
      })
      const sessionGrants = await sessionGrantOrigins(account.smartAccountAddress).catch(() => [])
      sendResponse(
        ok({ smartAccountAddress: account.smartAccountAddress, rules: data.rules, sessionGrants })
      )
      return true
    }

    case 'RULE_EXECUTE_CHANGE': {
      const req = message.payload as ExecuteRuleChangeRequest
      const account = await resolveRulesAccount(req.smartAccountAddress)
      try {
        const data = await executeRuleChange(req.op, { activeAccount: account })
        await noteSessionRuleChange(account.smartAccountAddress, req.op).catch(() => {})
        await finishOutcome({
          surface: req.surface,
          kind: 'accessRules',
          status: 'success',
          payload: { op: req.op, result: data },
        })
        sendResponse(ok(data))
      } catch (e) {
        await finishOutcome({
          surface: req.surface,
          kind: 'accessRules',
          status: 'failure',
          error: ruleErrorMessage(toSerializableError(e), 'Could not change this permission.'),
          payload: { op: req.op, code: toSerializableError(e).code },
        })
        throw e
      }
      return true
    }

    case 'RULE_RESUME_CONFIRM': {
      const req = (message.payload ?? {}) as RuleResumeConfirmRequest
      const account = await resolveRulesAccount(req.smartAccountAddress)
      sendResponse(ok(await resumeRuleConfirm(account)))
      return true
    }

    default:
      return false
  }
}
