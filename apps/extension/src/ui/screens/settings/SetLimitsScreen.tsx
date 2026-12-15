import { useMemo } from 'react'

import radioOnUrl from 'url:../../../../assets/settings/radio-on.svg'

import { FlowPage } from '../../components/page/FlowPage'
import { FLOW_CARD_CLASS, FlowSection } from '../../components/page/flowUi'
import { OnboardingPillButton } from '../../onboarding/components/OnboardingPillButton'
import { PermissionsProgressDots } from './permissions/PermissionsProgressDots'
import {
  SETTINGS_FIELD_CLASS,
  SETTINGS_FIELD_INPUT_CLASS,
  SettingsFormField,
} from './SettingsFormField'

type DurationOption = '1hour' | '1day' | '1week' | '1month'
type AllowedAction = 'transfer' | 'swap' | 'offers'

/** Form state, held by PermissionsFlow so going back and forth keeps what was entered. */
export type SessionLimitsForm = {
  duration: DurationOption | null
  limit: string
  allowed: Record<AllowedAction, boolean>
}

export const EMPTY_SESSION_LIMITS: SessionLimitsForm = {
  duration: null,
  limit: '',
  allowed: { transfer: false, swap: false, offers: false },
}

const DURATIONS: { value: DurationOption; label: string }[] = [
  { value: '1hour', label: '1 Hour' },
  { value: '1day', label: '1 Day' },
  { value: '1week', label: '1 Week' },
  { value: '1month', label: '1 Month' },
]

const ACTIONS: { action: AllowedAction; title: string; subtitle: string }[] = [
  {
    action: 'transfer',
    title: 'Transfer Tokens',
    subtitle: 'Allow sending funds within limit',
  },
  { action: 'swap', title: 'Swap Tokens', subtitle: 'Allow trading tokens on DEX' },
  { action: 'offers', title: 'Manage Offers', subtitle: 'Create or cancel trade offers' },
]

function DurationButton({
  label,
  selected,
  onClick,
}: {
  label: string
  selected: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={[
        'flex h-12 w-full items-center justify-center rounded-[40px] border border-solid bg-[#0f0f0f] px-5 text-[16px] font-medium leading-6',
        selected ? 'border-[#76b101] text-white' : 'border-[#1a1a1a] text-[#706f6f]',
      ].join(' ')}
    >
      {label}
    </button>
  )
}

function AllowedActionRow({
  title,
  subtitle,
  checked,
  onToggle,
}: {
  title: string
  subtitle: string
  checked: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={onToggle}
      className={`${FLOW_CARD_CLASS} flex items-center justify-between gap-3 px-5 py-[14px] text-left`}
    >
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-[16px] font-medium leading-6 text-white">{title}</span>
        <span className="text-[14px] font-normal leading-5 tracking-[0.14px] text-[#706f6f]">
          {subtitle}
        </span>
      </span>
      {checked ? (
        <img src={radioOnUrl} alt="" className="block size-5 shrink-0" aria-hidden />
      ) : (
        // radio-off.svg is nearly the card's own color, so the empty ring is drawn lighter here.
        <span
          className="block size-5 shrink-0 rounded-full border border-solid border-[#383838]"
          aria-hidden
        />
      )}
    </button>
  )
}

export function SetLimitsScreen({
  form,
  onFormChange,
  onBack,
  onContinue,
}: {
  form: SessionLimitsForm
  onFormChange: (form: SessionLimitsForm) => void
  onBack: () => void
  onContinue: (result: {
    duration: '1 Hour' | '1 Day' | '1 Week' | '1 Month'
    spendingLimitAmount: string
    spendingLimitCurrency: 'USDC'
    allowed: Array<'Transfer' | 'Swap' | 'Offers'>
  }) => void
}) {
  const { duration, limit, allowed } = form

  const canContinue = useMemo(() => {
    if (!duration) return false
    const numeric = Number(limit.replace(/,/g, ''))
    if (!Number.isFinite(numeric) || numeric <= 0) return false
    return Object.values(allowed).some(Boolean)
  }, [allowed, duration, limit])

  const durationLabel: '1 Hour' | '1 Day' | '1 Week' | '1 Month' | null =
    duration === '1hour'
      ? '1 Hour'
      : duration === '1day'
        ? '1 Day'
        : duration === '1week'
          ? '1 Week'
          : duration === '1month'
            ? '1 Month'
            : null

  const allowedLabels: Array<'Transfer' | 'Swap' | 'Offers'> = [
    allowed.transfer ? 'Transfer' : null,
    allowed.swap ? 'Swap' : null,
    allowed.offers ? 'Offers' : null,
  ].filter((x): x is 'Transfer' | 'Swap' | 'Offers' => x != null)

  return (
    <FlowPage
      title="Set Limits"
      onBack={onBack}
      rightAction={<PermissionsProgressDots activeCount={2} />}
      footer={
        <OnboardingPillButton
          disabled={!canContinue}
          onClick={() => {
            if (!canContinue || !durationLabel) return
            onContinue({
              duration: durationLabel,
              spendingLimitAmount: limit.trim(),
              spendingLimitCurrency: 'USDC',
              allowed: allowedLabels,
            })
          }}
        >
          Continue
        </OnboardingPillButton>
      }
    >
      <FlowSection label="Duration">
        <div role="radiogroup" aria-label="Duration" className="grid w-full grid-cols-2 gap-3">
          {DURATIONS.map((option) => (
            <DurationButton
              key={option.value}
              label={option.label}
              selected={duration === option.value}
              onClick={() => onFormChange({ ...form, duration: option.value })}
            />
          ))}
        </div>
      </FlowSection>

      <SettingsFormField label="Total Spending Limit" htmlFor="session-limit">
        <div className={SETTINGS_FIELD_CLASS}>
          <input
            id="session-limit"
            type="text"
            inputMode="decimal"
            value={limit}
            onChange={(e) => onFormChange({ ...form, limit: e.target.value })}
            placeholder="0.00"
            autoComplete="off"
            className={SETTINGS_FIELD_INPUT_CLASS}
          />
          <span className="shrink-0 text-[16px] font-medium leading-6 text-white">USDC</span>
        </div>
      </SettingsFormField>

      <FlowSection label="Allowed Actions">
        {ACTIONS.map(({ action, title, subtitle }) => (
          <AllowedActionRow
            key={action}
            title={title}
            subtitle={subtitle}
            checked={allowed[action]}
            onToggle={() =>
              onFormChange({ ...form, allowed: { ...allowed, [action]: !allowed[action] } })
            }
          />
        ))}
      </FlowSection>
    </FlowPage>
  )
}
