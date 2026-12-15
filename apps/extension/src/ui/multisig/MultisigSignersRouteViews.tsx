import React, { useCallback, useEffect, useMemo, useState } from 'react'

import type {
  CreateMultisigProposalRequest,
  CreateMultisigProposalResponse,
  ListMultisigAccountsResponse,
  MultisigAccountMember,
  StoredAccount,
} from '@latch/types'

import { sendToBackground } from '../lib/backgroundClient'
import { MultisigSignersScreen, type MultisigSignersStatus } from './MultisigSignersScreen'
import {
  addSignerRequest,
  localPasskeyCandidates,
  memberViews,
  removeSignerRequest,
  setThresholdRequest,
  signerChangeErrorMessage,
} from './signerChanges'

/**
 * `multisigSigners` route: loads the active multisig wallet's members and threshold, and turns
 * each change into a proposal (`MULTISIG_CREATE_PROPOSAL`), then opens it for approval.
 */
export function MultisigSignersRouteViews({
  activeAccount,
  accounts,
  onSetRoute,
  onOpenProposal,
  onRefreshAccounts,
}: {
  activeAccount: StoredAccount | undefined
  accounts: StoredAccount[]
  onSetRoute: (route: string) => void
  onOpenProposal: (proposalId: string) => void
  onRefreshAccounts: () => Promise<void>
}) {
  const address = activeAccount?.smartAccountAddress
  const [status, setStatus] = useState<MultisigSignersStatus>('loading')
  const [members, setMembers] = useState<MultisigAccountMember[]>([])
  const [threshold, setThreshold] = useState<number | null>(
    activeAccount?.multisigThreshold ?? null
  )
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (!address) return
    setStatus('loading')
    setError(null)
    const res = await sendToBackground<undefined, ListMultisigAccountsResponse>({
      type: 'MULTISIG_LIST_ACCOUNTS',
      payload: undefined,
    })
    if (!res.ok) {
      setError(signerChangeErrorMessage(res.error))
      setStatus('error')
      return
    }
    const account = res.data?.accounts?.find((a) => a.smartAccountAddress === address)
    if (!account) {
      setError("This wallet isn't listed for your session. Open it from Multisig Wallets first.")
      setStatus('error')
      return
    }
    setMembers(account.members ?? [])
    setThreshold(account.threshold ?? activeAccount?.multisigThreshold ?? null)
    setStatus('ready')
    // Keep the local account (threshold shown elsewhere) in step with the server.
    if (account.threshold != null && account.threshold !== activeAccount?.multisigThreshold) {
      void sendToBackground({ type: 'MULTISIG_SYNC_LOCAL_ACCOUNTS', payload: {} })
        .then(() => onRefreshAccounts())
        .catch(() => {})
    }
  }, [address, activeAccount?.multisigThreshold, onRefreshAccounts])

  useEffect(() => {
    void load()
  }, [load])

  const views = useMemo(
    () => memberViews(members, activeAccount?.multisigMemberId),
    [members, activeAccount?.multisigMemberId]
  )
  const localPasskeys = useMemo(
    () => localPasskeyCandidates(accounts, members),
    [accounts, members]
  )

  const propose = useCallback(
    async (req: CreateMultisigProposalRequest) => {
      setBusy(true)
      setError(null)
      try {
        const res = await sendToBackground<
          CreateMultisigProposalRequest,
          CreateMultisigProposalResponse
        >({ type: 'MULTISIG_CREATE_PROPOSAL', payload: req })
        if (!res.ok || !res.data?.id) {
          setError(signerChangeErrorMessage(res.error))
          return
        }
        onOpenProposal(res.data.id)
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e))
      } finally {
        setBusy(false)
      }
    },
    [onOpenProposal]
  )

  if (!address || activeAccount?.mode !== 'multisig') {
    return (
      <MultisigSignersScreen
        status="error"
        threshold={null}
        members={[]}
        localPasskeys={[]}
        error="Signers and thresholds can be changed on multisig wallets only."
        busy={false}
        onBack={() => onSetRoute('accessRules')}
        onRetry={() => onSetRoute('accessRules')}
        onProposeThreshold={() => {}}
        onProposeAdd={() => {}}
        onProposeRemove={() => {}}
      />
    )
  }

  return (
    <MultisigSignersScreen
      status={status}
      threshold={threshold}
      members={views}
      localPasskeys={localPasskeys}
      error={error}
      busy={busy}
      onBack={() => onSetRoute('accessRules')}
      onRetry={() => void load()}
      onProposeThreshold={(t) => void propose(setThresholdRequest(address, t))}
      onProposeAdd={(m) => void propose(addSignerRequest(address, m))}
      onProposeRemove={(id) => void propose(removeSignerRequest(address, id))}
    />
  )
}
