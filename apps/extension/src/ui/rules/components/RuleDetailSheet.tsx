import React, { useEffect, useState } from 'react'

import type { RuleOp } from '@latch/types'

import { BottomSheet } from '../../components/page/BottomSheet'
import {
  FLOW_CARD_CLASS,
  FlowDetailRow,
  FlowError,
  FlowHint,
  SecondaryPillButton,
} from '../../components/page/flowUi'
import {
  SETTINGS_FIELD_CLASS,
  SETTINGS_FIELD_INPUT_CLASS,
  SettingsFormField,
} from '../../screens/settings/SettingsFormField'
import type { RuleView } from '../ruleDisplay'
import { parseLimitInput } from '../ruleFormat'
import {
  DurationPicker,
  EMPTY_DURATION,
  durationSeconds,
  type DurationValue,
} from './DurationPicker'

type Mode = 'details' | 'extend' | 'limit' | 'revoke'

const PRIMARY_PILL =
  'flex h-12 min-w-0 flex-1 items-center justify-center whitespace-nowrap rounded-[100px] bg-white px-3 py-3 text-[16px] font-medium leading-6 text-[#111] disabled:cursor-not-allowed disabled:opacity-50'

/**
 * Details for one rule. Sessions and allowances also offer Extend, Revoke and (allowances)
 * Change limit; every other purpose is read-only. Actions stay inline (busy state, no route
 * swap) so the passkey prompt keeps its user gesture.
 */
export function RuleDetailSheet({
  view,
  busy,
  error,
  onClose,
  onSubmit,
}: {
  view: RuleView | null
  busy: boolean
  error: string | null
  onClose: () => void
  onSubmit: (op: RuleOp) => void
}) {
  const [mode, setMode] = useState<Mode>('details')
  const [duration, setDuration] = useState<DurationValue>(EMPTY_DURATION)
  const [limit, setLimit] = useState('')

  useEffect(() => {
    setMode('details')
    setDuration(EMPTY_DURATION)
    setLimit('')
  }, [view?.ruleId])

  if (!view) return null
  const ruleKind = view.purpose === 'session' ? 'session' : 'allowance'
  const close = () => {
    if (!busy) onClose()
  }
  const limitCheck = view.decimals != null ? parseLimitInput(limit, view.decimals) : null
  const extendSeconds = durationSeconds(duration)

  const title =
    mode === 'extend'
      ? 'Change expiry'
      : mode === 'limit'
        ? 'Change limit'
        : mode === 'revoke'
          ? 'Revoke permission?'
          : `${view.title}${view.target ? ` · ${view.target}` : ''}`

  return (
    <BottomSheet isOpen title={title} onClose={close}>
      <div className="flex w-full flex-col gap-4">
        {mode === 'details' ? (
          <>
            <div className={`${FLOW_CARD_CLASS} flex flex-col gap-1 px-5 py-3`}>
              <FlowDetailRow label="Rule">#{view.ruleId}</FlowDetailRow>
              {view.target ? <FlowDetailRow label="Target">{view.target}</FlowDetailRow> : null}
              {view.limitLine ? (
                <FlowDetailRow label="Used">
                  <span className="min-w-0 truncate">{view.limitLine}</span>
                </FlowDetailRow>
              ) : null}
              {view.allowedFns.length > 0 ? (
                <FlowDetailRow label="Functions">
                  <span className="min-w-0 break-words">{view.allowedFns.join(', ')}</span>
                </FlowDetailRow>
              ) : null}
              <FlowDetailRow label="Expires">
                {view.expired ? 'Expired' : (view.expiresAt ?? 'Never')}
              </FlowDetailRow>
              <FlowDetailRow label="Signers">
                <span className="min-w-0 truncate">
                  {view.signers.map((s) => s.label).join(', ') || '—'}
                </span>
              </FlowDetailRow>
            </div>
            {view.purpose === 'unknown' ? (
              <FlowHint>Set up outside Latch. It can only be viewed here.</FlowHint>
            ) : null}
            {view.manageable ? (
              <div className="flex w-full flex-col gap-3">
                <div className="flex w-full gap-3">
                  <SecondaryPillButton
                    className="!w-auto min-w-0 flex-1 !px-3"
                    onClick={() => setMode('extend')}
                  >
                    Extend
                  </SecondaryPillButton>
                  {view.purpose === 'allowance' ? (
                    <SecondaryPillButton
                      className="!w-auto min-w-0 flex-1 !px-3"
                      onClick={() => setMode('limit')}
                    >
                      Change limit
                    </SecondaryPillButton>
                  ) : null}
                </div>
                <SecondaryPillButton className="!text-[#ea471e]" onClick={() => setMode('revoke')}>
                  Revoke
                </SecondaryPillButton>
              </div>
            ) : null}
          </>
        ) : null}

        {mode === 'extend' ? (
          <DurationPicker label="New expiry, from now" value={duration} onChange={setDuration} />
        ) : null}

        {mode === 'limit' ? (
          <SettingsFormField label="Limit per period" htmlFor="rule-limit">
            <div className={SETTINGS_FIELD_CLASS}>
              <input
                id="rule-limit"
                type="text"
                inputMode="decimal"
                value={limit}
                onChange={(e) => setLimit(e.target.value)}
                placeholder="0.00"
                autoComplete="off"
                className={SETTINGS_FIELD_INPUT_CLASS}
              />
              {view.asset ? (
                <span className="shrink-0 text-[16px] font-medium leading-6 text-white">
                  {view.asset.code}
                </span>
              ) : null}
            </div>
            {limit && limitCheck && !limitCheck.ok ? (
              <FlowError>{limitCheck.error}</FlowError>
            ) : null}
          </SettingsFormField>
        ) : null}

        {mode === 'revoke' ? (
          <p className="break-words text-center text-[16px] font-normal leading-6 text-[#706f6f]">
            This key loses access as soon as the change lands. You can grant it again later.
          </p>
        ) : null}

        {error ? <FlowError>{error}</FlowError> : null}

        {mode !== 'details' ? (
          <div className="flex w-full gap-3">
            <SecondaryPillButton
              className="!w-auto min-w-0 flex-1 !px-3"
              disabled={busy}
              onClick={() => setMode('details')}
            >
              Back
            </SecondaryPillButton>
            <button
              type="button"
              className={PRIMARY_PILL}
              disabled={
                busy ||
                (mode === 'extend' && extendSeconds == null) ||
                (mode === 'limit' && !limitCheck?.ok)
              }
              onClick={() => {
                if (mode === 'extend' && extendSeconds != null) {
                  onSubmit({
                    kind: 'extend',
                    ruleKind,
                    ruleId: view.ruleId,
                    durationSeconds: extendSeconds,
                  })
                } else if (mode === 'limit' && limitCheck?.ok) {
                  onSubmit({
                    kind: 'allowance_limit',
                    ruleId: view.ruleId,
                    limit: limitCheck.value,
                  })
                } else if (mode === 'revoke') {
                  onSubmit({ kind: 'revoke', ruleKind, ruleId: view.ruleId })
                }
              }}
            >
              {busy ? 'Signing…' : mode === 'revoke' ? 'Revoke' : 'Sign & save'}
            </button>
          </div>
        ) : null}
      </div>
    </BottomSheet>
  )
}
