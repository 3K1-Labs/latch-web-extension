import React, { useMemo, useState } from 'react'

import type { AllowancePeriod, RuleOp } from '@latch/types'

import { FlowPage } from '../components/page/FlowPage'
import {
  FLOW_CARD_CLASS,
  FlowDetailRow,
  FlowEmptyCard,
  FlowError,
  FlowSection,
} from '../components/page/flowUi'
import { OnboardingPillButton } from '../onboarding/components/OnboardingPillButton'
import { PermissionsInfoCard } from '../screens/settings/permissions/PermissionsInfoCard'
import { PermissionsProgressDots } from '../screens/settings/permissions/PermissionsProgressDots'
import {
  SETTINGS_FIELD_CLASS,
  SETTINGS_FIELD_INPUT_CLASS,
  SettingsFormField,
} from '../screens/settings/SettingsFormField'
import { ChoicePills } from './components/ChoicePills'
import {
  DURATION_OPTIONS,
  DurationPicker,
  EMPTY_DURATION,
  durationSeconds,
  type DurationValue,
} from './components/DurationPicker'
import type { RuleAsset } from './ruleDisplay'
import {
  ed25519PublicKeyHex,
  gAddressFromKeyHex,
  parseLimitInput,
  shortAddress,
} from './ruleFormat'

const PERIODS: { value: AllowancePeriod; label: string }[] = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
]

export type AllowanceForm = {
  assetId: string | null
  limit: string
  period: AllowancePeriod | null
  duration: DurationValue
  spender: string
}

export const EMPTY_ALLOWANCE_FORM: AllowanceForm = {
  assetId: null,
  limit: '',
  period: null,
  duration: EMPTY_DURATION,
  spender: '',
}

function approxEnd(seconds: number, nowMs = Date.now()): string {
  return new Date(nowMs + seconds * 1000).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/** Validated op from the form, or the first problem to show. */
export function allowanceOpFromForm(
  form: AllowanceForm,
  assets: RuleAsset[]
):
  | { ok: true; op: Extract<RuleOp, { kind: 'allowance_create' }>; asset: RuleAsset }
  | { ok: false; error: string | null } {
  const asset = assets.find((a) => a.assetId === form.assetId)
  if (!asset) return { ok: false, error: null }
  const limit = parseLimitInput(form.limit, asset.decimals)
  if (!limit.ok) return { ok: false, error: form.limit ? limit.error : null }
  if (!form.period) return { ok: false, error: null }
  const seconds = durationSeconds(form.duration)
  if (seconds == null) return { ok: false, error: null }
  if (!form.spender.trim()) return { ok: false, error: null }
  if (!ed25519PublicKeyHex(form.spender)) {
    return {
      ok: false,
      error: 'The spender must be a Stellar G-address or a 64-character hex key.',
    }
  }
  return {
    ok: true,
    asset,
    op: {
      kind: 'allowance_create',
      assetId: asset.assetId,
      spenderPublicKey: form.spender.trim(),
      limit: limit.value,
      period: form.period,
      durationSeconds: seconds,
    },
  }
}

/**
 * Grant an allowance: one token, a limit per day/week/month, an expiry, and the spender's
 * public key. Latch never holds the spender's private key. Form → review; the parent signs.
 */
export function GrantAllowanceFlow({
  assets,
  busy,
  error,
  onBack,
  onSubmit,
}: {
  assets: RuleAsset[]
  busy: boolean
  error: string | null
  onBack: () => void
  onSubmit: (op: Extract<RuleOp, { kind: 'allowance_create' }>) => void
}) {
  const [step, setStep] = useState<'form' | 'review'>('form')
  const [form, setForm] = useState<AllowanceForm>(EMPTY_ALLOWANCE_FORM)
  const checked = useMemo(() => allowanceOpFromForm(form, assets), [form, assets])

  if (step === 'review' && checked.ok) {
    const { op, asset } = checked
    const durationLabel =
      form.duration.choice && form.duration.choice !== 'custom'
        ? DURATION_OPTIONS.find((o) => o.value === form.duration.choice)?.label
        : `${form.duration.customHours} hours`
    const hex = ed25519PublicKeyHex(op.spenderPublicKey) ?? ''
    const spenderG = gAddressFromKeyHex(hex)
    return (
      <FlowPage
        title="Review & Confirm"
        onBack={busy ? undefined : () => setStep('form')}
        rightAction={<PermissionsProgressDots activeCount={3} />}
        footer={
          <>
            {error ? <FlowError>{error}</FlowError> : null}
            <OnboardingPillButton disabled={busy} onClick={() => onSubmit(op)}>
              {busy ? 'Signing…' : 'Sign & grant'}
            </OnboardingPillButton>
          </>
        }
      >
        <div className={`${FLOW_CARD_CLASS} flex flex-col gap-1 px-5 py-4`}>
          <FlowDetailRow label="Token">{asset.code}</FlowDetailRow>
          <FlowDetailRow label="Limit">
            <span className="min-w-0 truncate">
              {op.limit} {asset.code} per {op.period}
            </span>
          </FlowDetailRow>
          <FlowDetailRow label="Duration">{durationLabel}</FlowDetailRow>
          <FlowDetailRow label="Spender">
            <span className="min-w-0 truncate font-mono" title={spenderG ?? hex}>
              {shortAddress(spenderG ?? hex, 6, 6)}
            </span>
          </FlowDetailRow>
        </div>
        <PermissionsInfoCard title="What this allows">
          This key can only send {asset.code}, up to {op.limit} per {op.period}, until about{' '}
          {approxEnd(op.durationSeconds)}. The spender pays their own network fees.
        </PermissionsInfoCard>
        <PermissionsInfoCard title="Security Warning" tone="warning">
          The spender can move this token without asking you each time. Only grant it to a key you
          trust. You can change or revoke it any time from Permissions.
        </PermissionsInfoCard>
      </FlowPage>
    )
  }

  const asset = assets.find((a) => a.assetId === form.assetId)
  return (
    <FlowPage
      title="New Allowance"
      onBack={onBack}
      rightAction={<PermissionsProgressDots activeCount={form.assetId ? 2 : 1} />}
      footer={
        <OnboardingPillButton
          disabled={!checked.ok}
          onClick={() => checked.ok && setStep('review')}
        >
          Continue
        </OnboardingPillButton>
      }
    >
      <FlowSection label="Token">
        {assets.length === 0 ? (
          <FlowEmptyCard>No tokens found in this wallet yet.</FlowEmptyCard>
        ) : (
          <ChoicePills
            label="Token"
            options={assets.map((a) => ({ value: a.assetId, label: a.code }))}
            value={form.assetId}
            onChange={(assetId) => setForm({ ...form, assetId })}
          />
        )}
      </FlowSection>

      <SettingsFormField label="Limit per period" htmlFor="allowance-limit">
        <div className={SETTINGS_FIELD_CLASS}>
          <input
            id="allowance-limit"
            type="text"
            inputMode="decimal"
            value={form.limit}
            onChange={(e) => setForm({ ...form, limit: e.target.value })}
            placeholder="0.00"
            autoComplete="off"
            className={SETTINGS_FIELD_INPUT_CLASS}
          />
          {asset ? (
            <span className="shrink-0 text-[16px] font-medium leading-6 text-white">
              {asset.code}
            </span>
          ) : null}
        </div>
      </SettingsFormField>

      <FlowSection label="Resets every">
        <ChoicePills
          label="Period"
          options={PERIODS}
          value={form.period}
          onChange={(period) => setForm({ ...form, period })}
        />
      </FlowSection>

      <DurationPicker
        value={form.duration}
        onChange={(duration) => setForm({ ...form, duration })}
      />

      <SettingsFormField label="Spender key" htmlFor="allowance-spender">
        <div className={SETTINGS_FIELD_CLASS}>
          <input
            id="allowance-spender"
            type="text"
            value={form.spender}
            onChange={(e) => setForm({ ...form, spender: e.target.value })}
            placeholder="G… address or 64-hex key"
            autoComplete="off"
            spellCheck={false}
            className={`${SETTINGS_FIELD_INPUT_CLASS} font-mono`}
          />
        </div>
      </SettingsFormField>

      {!checked.ok && checked.error ? <FlowError>{checked.error}</FlowError> : null}
    </FlowPage>
  )
}
