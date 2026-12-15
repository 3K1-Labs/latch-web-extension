import type { MultisigExecuteProposalResponse } from '@latch/types'

import { executeMultisigProposal } from '../backend'
import { syncLocalMultisigAccountsFromBackend } from './syncLocalAccounts'

/**
 * Execute a proposal (`POST /api/multisig/proposals/:id/execute`).
 *
 * For a signer or threshold change (`ruleChange`), the member list matters afterwards:
 * - `membersPending: false` → re-sync local multisig accounts now (threshold, members);
 * - `membersPending: true` → the change is on chain (or landing); the server updates members in
 *   its next sweep (~1 min). The UI re-syncs later.
 * - legacy `members_not_updated` (500) → the change executed; treat as `membersPending: true`.
 */
export async function executeMultisigProposalInBackground(args: {
  proposalId: string
  ruleChange?: boolean
}): Promise<MultisigExecuteProposalResponse> {
  let res: MultisigExecuteProposalResponse
  try {
    res = await executeMultisigProposal(args.proposalId)
  } catch (e) {
    if ((e as { code?: unknown } | null)?.code === 'members_not_updated') {
      return { executed: true, membersPending: true }
    }
    throw e
  }
  if (args.ruleChange && res.membersPending !== true) {
    try {
      await syncLocalMultisigAccountsFromBackend()
    } catch (e) {
      // The change is on chain; a later sync (or the next screen load) catches up.
      console.warn('[latch] multisig sync after rule change failed', e)
      return { ...res, membersPending: true }
    }
  }
  return res
}
