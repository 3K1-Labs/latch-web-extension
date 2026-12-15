import React from 'react'

import { FlowHint, FlowSection } from '../../components/page/flowUi'
import {
  SETTINGS_FIELD_CLASS,
  SETTINGS_FIELD_INPUT_CLASS,
} from '../../screens/settings/SettingsFormField'
import { clampRuleDurationSeconds } from '../ruleFormat'
import { ChoicePills } from './ChoicePills'

export type DurationChoice = '1h' | '1d' | '7d' | '30d' | 'custom'

export const DURATION_OPTIONS: { value: DurationChoice; label: string }[] = [
  { value: '1h', label: '1 Hour' },
  { value: '1d', label: '1 Day' },
  { value: '7d', label: '7 Days' },
  { value: '30d', label: '30 Days' },
  { value: 'custom', label: 'Custom' },
]

const PRESET_SECONDS: Record<Exclude<DurationChoice, 'custom'>, number> = {
  '1h': 3_600,
  '1d': 86_400,
  '7d': 604_800,
  '30d': 2_592_000,
}

export type DurationValue = { choice: DurationChoice | null; customHours: string }

export const EMPTY_DURATION: DurationValue = { choice: null, customHours: '' }

/** Seconds for the picked duration, clamped to the backend's 10 min – 30 days, or null. */
export function durationSeconds(value: DurationValue): number | null {
  if (!value.choice) return null
  if (value.choice !== 'custom') return PRESET_SECONDS[value.choice]
  const hours = Number(value.customHours.trim())
  if (!Number.isFinite(hours) || hours <= 0) return null
  return clampRuleDurationSeconds(hours * 3600)
}

export function DurationPicker({
  label = 'Duration',
  value,
  onChange,
}: {
  label?: string
  value: DurationValue
  onChange: (value: DurationValue) => void
}) {
  return (
    <FlowSection label={label}>
      <ChoicePills
        label={label}
        options={DURATION_OPTIONS}
        value={value.choice}
        onChange={(choice) => onChange({ ...value, choice })}
      />
      {value.choice === 'custom' ? (
        <div className={SETTINGS_FIELD_CLASS}>
          <input
            aria-label="Custom duration in hours"
            type="text"
            inputMode="decimal"
            value={value.customHours}
            onChange={(e) => onChange({ ...value, customHours: e.target.value })}
            placeholder="Hours"
            autoComplete="off"
            className={SETTINGS_FIELD_INPUT_CLASS}
          />
          <span className="shrink-0 text-[16px] font-medium leading-6 text-white">hours</span>
        </div>
      ) : null}
      <FlowHint>Between 10 minutes and 30 days, counted from now. Expiry is approximate.</FlowHint>
    </FlowSection>
  )
}
