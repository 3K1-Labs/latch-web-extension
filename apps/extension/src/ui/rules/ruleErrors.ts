import type { SerializableError } from '@latch/types'

/** Plain-language copy for the context-rule routes' stable error codes (guide §6). */
export function ruleErrorMessage(error: SerializableError | undefined, fallback: string): string {
  switch (error?.code) {
    case 'policy_not_available':
      return 'Permissions are not available yet on this network.'
    case 'no_usable_rule':
      return "This wallet can't grant permissions (multisig or shared admin key)."
    case 'admin_signer_unavailable':
      return error.message?.trim() || "This wallet can't grant permissions here."
    case 'signer_not_proved':
      return "Verify with this wallet's passkey to continue."
    case 'not_a_signer':
      return "This passkey isn't a signer of this wallet."
    case 'unknown_account':
      return "This wallet isn't recognised on this network."
    case 'target_not_allowed':
      return "This contract can't be given a session."
    case 'rule_expiry_invalid':
      return 'Choose a duration between 10 minutes and 30 days.'
    case 'rule_exists':
      return 'A different permission already exists for this key on this token or contract. Change that one instead.'
    case 'rule_change_pending':
      return 'This permission was just prepared. Try again in a few minutes.'
    case 'rule_change_in_progress':
      return 'Another permission change is still in progress for this wallet.'
    case 'rules_changed':
      return "Your wallet's permissions changed. Review the list and try again."
    case 'rule_limit_reached':
      return 'This wallet has reached the maximum number of rules, signers or policies.'
    case 'context_rule_not_found':
      return 'That permission no longer exists.'
    case 'rule_not_manageable':
      return "This rule can't be changed here."
    case 'rule_index_failed':
      return 'The change went through, but the list has not caught up yet. Choose Finish to retry.'
    case 'rule_confirm_missing_hash':
      return 'The change was sent but could not be confirmed. Reopen Permissions in a moment.'
    case 'key_must_pay_own_fees':
      return 'That key must submit and pay for its own transactions.'
    case 'validation_error':
      return error.message?.trim() || 'Some details are not valid.'
    case 'sponsorship_limit_reached':
      return 'Latch has paid for as many changes on this wallet as it can for now. Try again later.'
    case 'not_sponsorable':
    case 'internal_error':
      // Usually Latch's fee sponsor isn't set up for this change yet. Nothing changed on chain.
      return "Latch couldn't submit this change right now. Nothing changed. Try again later."
    default:
      return error?.message?.trim() || fallback
  }
}

/** The failure only means this session must prove the wallet's passkey again. */
export function ruleErrorNeedsProof(error: SerializableError | undefined): boolean {
  return error?.code === 'signer_not_proved'
}

/** The list should be refetched: the rule set on chain moved under us. */
export function ruleErrorNeedsRefetch(error: SerializableError | undefined): boolean {
  return (
    error?.code === 'rules_changed' ||
    error?.code === 'context_rule_not_found' ||
    error?.code === 'rule_not_manageable'
  )
}
