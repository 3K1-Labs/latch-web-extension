import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import type {
  ContextRule,
  ExecuteRuleChangeRequest,
  ExecuteRuleChangeResponse,
  RuleOp,
  RuleResumeConfirmRequest,
  RuleResumeConfirmResponse,
  RulesListRequest,
  RulesListResponse,
  SerializableError,
  SmartAccountBalanceRow,
  StoredAccount,
} from '@latch/types'

import {
  clearPendingWalletOutcome,
  consumePendingWalletOutcomeIf,
  writePendingWalletOutcome,
} from '../../lib/walletOutcome'
import { ResultLayout, ResultPrimaryButton } from '../components/ResultLayout'
import { FailureMascot, SuccessMascot } from '../components/ResultMascots'
import { SecondaryPillButton } from '../components/page/flowUi'
import { sendToBackground } from '../lib/backgroundClient'
import { provePasskeyForAccount } from '../signers/provePasskey'
import { AccessRulesScreen, type AccessRulesStatus } from './AccessRulesScreen'
import { RuleDetailSheet } from './components/RuleDetailSheet'
import { GrantAllowanceFlow } from './GrantAllowanceFlow'
import { describeRule, groupRules, ruleAssetsFromPortfolio } from './ruleDisplay'
import { ruleErrorMessage, ruleErrorNeedsProof, ruleErrorNeedsRefetch } from './ruleErrors'

function hostnameOf(origin: string): string {
  try {
    return new URL(origin).hostname
  } catch {
    return origin
  }
}

/** `policy_not_available` is cached per deployment for this UI session. */
const unavailableByAccount = new Set<string>()

type GrantResult =
  | { kind: 'success'; ruleId: number; op: RuleOp }
  | {
      kind: 'exists'
      ruleId: number
      op: Extract<RuleOp, { kind: 'allowance_create' }>
      expiryDiffers: boolean
    }
  | { kind: 'failure'; message: string; op: RuleOp }

function opDoneNotice(op: RuleOp): string {
  switch (op.kind) {
    case 'allowance_create':
      return 'Allowance granted.'
    case 'session_create':
      return 'Session granted.'
    case 'allowance_limit':
      return 'Limit updated.'
    case 'extend':
      return 'Expiry updated.'
    case 'revoke':
      return 'Permission revoked.'
  }
}

export function AccessRulesRouteViews({
  route,
  surface,
  activeAccount,
  portfolioRows,
  onSetRoute,
}: {
  route: string
  surface: 'popup' | 'sidepanel'
  activeAccount: StoredAccount | undefined
  portfolioRows: SmartAccountBalanceRow[]
  onSetRoute: (route: string) => void
}) {
  const smartAccountAddress = activeAccount?.smartAccountAddress
  const isMultisig = activeAccount?.mode === 'multisig' || activeAccount?.multisigThreshold != null
  const [rules, setRules] = useState<ContextRule[]>([])
  /** dApp origin per session rule this install granted (`requestSession`). */
  const [originsByRuleId, setOriginsByRuleId] = useState<Record<number, string>>({})
  const [status, setStatus] = useState<AccessRulesStatus>('loading')
  const [listError, setListError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busyLabel, setBusyLabel] = useState<string | null>(null)
  const [pendingConfirm, setPendingConfirm] = useState(false)
  const [selectedRuleId, setSelectedRuleId] = useState<number | null>(null)
  const [changeBusy, setChangeBusy] = useState(false)
  const [changeError, setChangeError] = useState<string | null>(null)
  const [grantResult, setGrantResult] = useState<GrantResult | null>(null)
  const loadGen = useRef(0)

  const assets = useMemo(() => ruleAssetsFromPortfolio(portfolioRows), [portfolioRows])

  const loadRules = useCallback(async () => {
    if (!smartAccountAddress) return
    const gen = ++loadGen.current
    if (unavailableByAccount.has(smartAccountAddress)) {
      setStatus('unavailable')
      return
    }
    const res = await sendToBackground<RulesListRequest, RulesListResponse>({
      type: 'RULES_LIST',
      payload: { smartAccountAddress },
    })
    if (gen !== loadGen.current) return
    if (res.ok) {
      setRules(res.data?.rules ?? [])
      setOriginsByRuleId(
        Object.fromEntries(
          (res.data?.sessionGrants ?? []).map((g) => [g.ruleId, hostnameOf(g.origin)])
        )
      )
      setListError(null)
      setStatus('ready')
      return
    }
    if (res.error?.code === 'policy_not_available') {
      unavailableByAccount.add(smartAccountAddress)
      setStatus('unavailable')
    } else if (ruleErrorNeedsProof(res.error)) {
      setStatus('verify')
    } else {
      setListError(ruleErrorMessage(res.error, 'Could not load permissions.'))
      setStatus('error')
    }
  }, [smartAccountAddress])

  /** Finish a change that landed but whose confirm did not complete. */
  const resumePending = useCallback(
    async (manual: boolean) => {
      if (!smartAccountAddress) return
      if (manual) setBusyLabel('Finishing the last change…')
      try {
        const res = await sendToBackground<RuleResumeConfirmRequest, RuleResumeConfirmResponse>({
          type: 'RULE_RESUME_CONFIRM',
          payload: { smartAccountAddress, surface },
        })
        if (res.ok) {
          setPendingConfirm(false)
          if (res.data?.resumed && res.data.op) {
            setNotice(opDoneNotice(res.data.op))
            await loadRules()
          }
        } else {
          setPendingConfirm(true)
          if (manual) setListError(ruleErrorMessage(res.error, 'Could not finish the change.'))
        }
      } finally {
        if (manual) setBusyLabel(null)
      }
    },
    [loadRules, smartAccountAddress, surface]
  )

  // Refetch on open and on account / network switch (the address changes).
  useEffect(() => {
    if (route !== 'accessRules') return
    setStatus('loading')
    setNotice(null)
    setListError(null)
    setSelectedRuleId(null)
    void loadRules()
    void resumePending(false)
  }, [route, loadRules, resumePending])

  // A popup destroyed by the passkey window lands its result here.
  useEffect(() => {
    void (async () => {
      const outcome = await consumePendingWalletOutcomeIf('accessRules')
      if (!outcome || outcome.status === 'in_progress') return
      const op = (outcome.payload?.op ?? null) as RuleOp | null
      if (outcome.status === 'success' && op) setNotice(opDoneNotice(op))
      if (outcome.status === 'failure')
        setListError(outcome.error ?? 'Could not change this permission.')
      await loadRules()
    })()
  }, [loadRules])

  const prove = useCallback(async () => {
    setBusyLabel('Verifying your passkey…')
    try {
      await provePasskeyForAccount(surface, activeAccount)
      setStatus('loading')
      await loadRules()
    } catch (e) {
      setListError(e instanceof Error ? e.message : String(e))
      setStatus('error')
    } finally {
      setBusyLabel(null)
    }
  }, [activeAccount, loadRules, surface])

  /** Build → sign → submit → confirm in the background. Proves the passkey once if asked. */
  const runChange = useCallback(
    async (
      op: RuleOp
    ): Promise<
      { ok: true; data: ExecuteRuleChangeResponse } | { ok: false; error?: SerializableError }
    > => {
      if (!smartAccountAddress) return { ok: false, error: { message: 'No active wallet.' } }
      const send = async () => {
        if (surface === 'popup') {
          await writePendingWalletOutcome({
            kind: 'accessRules',
            status: 'in_progress',
            payload: { op },
          })
        }
        const res = await sendToBackground<ExecuteRuleChangeRequest, ExecuteRuleChangeResponse>({
          type: 'RULE_EXECUTE_CHANGE',
          payload: { op, smartAccountAddress, surface },
        })
        // This surface is alive and read the answer: don't replay it on the next open.
        if (surface === 'popup') await clearPendingWalletOutcome()
        return res
      }
      let res = await send()
      if (!res.ok && ruleErrorNeedsProof(res.error) && activeAccount?.mode === 'passkey') {
        await provePasskeyForAccount(surface, activeAccount)
        res = await send()
      }
      if (!res.ok && ruleErrorNeedsRefetch(res.error)) void loadRules()
      if (!res.ok && res.error?.code === 'rule_index_failed') setPendingConfirm(true)
      return res.ok && res.data ? { ok: true, data: res.data } : { ok: false, error: res.error }
    },
    [activeAccount, loadRules, smartAccountAddress, surface]
  )

  const submitSheetChange = useCallback(
    (op: RuleOp) => {
      void (async () => {
        setChangeBusy(true)
        setChangeError(null)
        try {
          const res = await runChange(op)
          if (!res.ok) {
            setChangeError(ruleErrorMessage(res.error, 'Could not change this permission.'))
            return
          }
          setSelectedRuleId(null)
          setNotice(opDoneNotice(op))
          await loadRules()
        } catch (e) {
          setChangeError(e instanceof Error ? e.message : String(e))
        } finally {
          setChangeBusy(false)
        }
      })()
    },
    [loadRules, runChange]
  )

  const submitGrant = useCallback(
    (op: Extract<RuleOp, { kind: 'allowance_create' }> | Extract<RuleOp, { kind: 'extend' }>) => {
      void (async () => {
        setChangeBusy(true)
        setChangeError(null)
        try {
          const res = await runChange(op)
          if (!res.ok) {
            const message = ruleErrorMessage(res.error, 'Could not grant this allowance.')
            // Field-level problems stay on the review screen; anything else is a failure result.
            if (
              res.error?.code === 'validation_error' ||
              res.error?.code === 'rule_change_pending'
            ) {
              setChangeError(message)
            } else {
              setGrantResult({ kind: 'failure', message, op })
            }
            return
          }
          if (res.data.alreadyConfigured && op.kind === 'allowance_create') {
            setGrantResult({
              kind: 'exists',
              ruleId: res.data.ruleId,
              op,
              expiryDiffers: res.data.expiryDiffers === true,
            })
            return
          }
          setGrantResult({ kind: 'success', ruleId: res.data.ruleId, op })
        } catch (e) {
          setChangeError(e instanceof Error ? e.message : String(e))
        } finally {
          setChangeBusy(false)
        }
      })()
    },
    [runChange]
  )

  const views = useMemo(
    () => rules.map((r) => describeRule(r, { assets, activeAccount, originsByRuleId })),
    [rules, assets, activeAccount, originsByRuleId]
  )
  const groups = useMemo(() => {
    const byId = new Map(views.map((v) => [v.ruleId, v]))
    return groupRules(rules).map((g) => ({
      key: g.key,
      label: g.label,
      rules: g.rules.map((r) => byId.get(r.ruleId)!),
    }))
  }, [rules, views])
  const selected = views.find((v) => v.ruleId === selectedRuleId) ?? null

  const backToList = () => {
    setGrantResult(null)
    setChangeError(null)
    onSetRoute('accessRules')
  }

  if (route === 'grantAllowance') {
    if (grantResult?.kind === 'success') {
      return (
        <ResultLayout
          mascot={<SuccessMascot />}
          title={grantResult.op.kind === 'extend' ? 'Allowance Extended!' : 'Allowance Granted!'}
          textGapClass="gap-[2.469px]"
          message={
            <p className="w-[303px] max-w-full break-words text-[18px] font-medium leading-[26px] text-[#706f6f]">
              {grantResult.op.kind === 'extend'
                ? `Rule #${grantResult.ruleId} now runs for the new duration.`
                : `The spender can now send up to the limit you set. It shows in Permissions as rule #${grantResult.ruleId}.`}
            </p>
          }
          onBack={backToList}
          onClose={backToList}
          footerPaddingClass="pb-2 pt-4"
          footer={<ResultPrimaryButton label="View Permissions" onClick={backToList} />}
        />
      )
    }
    if (grantResult?.kind === 'exists') {
      const op = grantResult.op
      return (
        <ResultLayout
          mascot={<SuccessMascot />}
          title="Already Granted"
          textGapClass="gap-[2.469px]"
          message={
            <p className="w-[303px] max-w-full break-words text-[18px] font-medium leading-[26px] text-[#706f6f]">
              You already gave this key this allowance (rule #{grantResult.ruleId}).
              {grantResult.expiryDiffers
                ? ' It ends at a different time. Extend it to the new duration?'
                : ''}
            </p>
          }
          onBack={backToList}
          onClose={backToList}
          footerPaddingClass="pb-2 pt-4"
          footer={
            <>
              {grantResult.expiryDiffers ? (
                <ResultPrimaryButton
                  label={changeBusy ? 'Signing…' : 'Extend instead'}
                  onClick={() => {
                    if (changeBusy) return
                    submitGrant({
                      kind: 'extend',
                      ruleKind: 'allowance',
                      ruleId: grantResult.ruleId,
                      durationSeconds: op.durationSeconds,
                    })
                  }}
                />
              ) : null}
              <SecondaryPillButton onClick={backToList} disabled={changeBusy}>
                View Permissions
              </SecondaryPillButton>
            </>
          }
        />
      )
    }
    if (grantResult?.kind === 'failure') {
      return (
        <ResultLayout
          mascot={<FailureMascot badgeLeft="84.28%" badgeTop="15.57%" />}
          title="Not Granted"
          textGapClass="gap-[2.469px]"
          message={
            <p className="w-[303px] max-w-full break-words text-[18px] font-medium leading-[26px] text-[#706f6f]">
              {grantResult.message}
            </p>
          }
          onBack={() => setGrantResult(null)}
          onClose={backToList}
          footerPaddingClass="pb-2 pt-4"
          footer={<ResultPrimaryButton label="Try Again" onClick={() => setGrantResult(null)} />}
        />
      )
    }
    return (
      <GrantAllowanceFlow
        assets={assets}
        busy={changeBusy}
        error={changeError}
        onBack={backToList}
        onSubmit={submitGrant}
      />
    )
  }

  return (
    <>
      <AccessRulesScreen
        status={status}
        groups={groups}
        error={listError}
        notice={notice}
        busyLabel={busyLabel}
        canGrant={!isMultisig && Boolean(smartAccountAddress)}
        isMultisig={isMultisig}
        onManageSigners={isMultisig ? () => onSetRoute('multisigSigners') : undefined}
        pendingConfirm={pendingConfirm}
        onBack={() => onSetRoute('home')}
        onGrantAllowance={() => {
          setGrantResult(null)
          setChangeError(null)
          onSetRoute('grantAllowance')
        }}
        onOpenRule={(ruleId) => {
          setChangeError(null)
          setSelectedRuleId(ruleId)
        }}
        onVerify={() => void prove()}
        onRetry={() => {
          setStatus('loading')
          void loadRules()
        }}
        onFinishPending={() => void resumePending(true)}
      />
      <RuleDetailSheet
        view={selected}
        busy={changeBusy}
        error={changeError}
        onClose={() => setSelectedRuleId(null)}
        onSubmit={submitSheetChange}
      />
    </>
  )
}
