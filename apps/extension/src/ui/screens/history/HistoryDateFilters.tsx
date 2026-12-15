import React, { useRef } from 'react'

import calendarIconUrl from 'url:../../../../assets/history/icon-calendar.svg'

/** Inclusive date range as `YYYY-MM-DD` strings (local dates from the native picker). */
export type HistoryDateRange = { start: string; end: string }

export const EMPTY_DATE_RANGE: HistoryDateRange = { start: '', end: '' }

const displayDate = new Intl.DateTimeFormat(undefined, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

function parseLocalDate(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!m) return null
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return Number.isNaN(d.getTime()) ? null : d
}

/** True when `createdAt` falls inside the range (start 00:00 to end 23:59:59.999, local time). */
export function isWithinDateRange(createdAt: string, range: HistoryDateRange): boolean {
  if (!range.start && !range.end) return true
  const t = new Date(createdAt).getTime()
  if (!Number.isFinite(t)) return false
  const start = parseLocalDate(range.start)
  if (start && t < start.getTime()) return false
  const end = parseLocalDate(range.end)
  if (end) {
    end.setHours(23, 59, 59, 999)
    if (t > end.getTime()) return false
  }
  return true
}

/** Date field (Figma 908:17667): opens the native date picker; shows the chosen date or the label. */
function DateField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string
  value: string
  min?: string
  max?: string
  onChange: (next: string) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const date = parseLocalDate(value)

  const openPicker = () => {
    const input = inputRef.current
    if (!input) return
    try {
      input.showPicker()
    } catch {
      input.focus()
    }
  }

  return (
    <div className="relative h-12 w-full shrink-0 overflow-clip rounded-[40px] border border-solid border-[#1a1a1a] bg-[#0f0f0f]">
      <button
        type="button"
        onClick={openPicker}
        className="flex size-full items-center justify-between gap-3 pl-[19px] pr-[21px] text-left"
        aria-label={date ? `${label}: ${displayDate.format(date)}` : label}
      >
        <span
          className={[
            'min-w-0 truncate text-[14px] font-normal leading-[22px] tracking-[0.14px]',
            date ? 'text-white' : 'text-[#a09f9f]',
          ].join(' ')}
        >
          {date ? displayDate.format(date) : label}
        </span>
        <span className="relative size-4 shrink-0 overflow-clip">
          <img
            src={calendarIconUrl}
            alt=""
            className="absolute left-[4.17%] top-[4.17%] block size-[91.67%]"
            aria-hidden
          />
        </span>
      </button>
      {/* Native picker anchored to the field; visually hidden, opened by the button above. */}
      <input
        ref={inputRef}
        type="date"
        value={value}
        min={min}
        max={max}
        onChange={(e) => onChange(e.target.value)}
        tabIndex={-1}
        aria-hidden
        className="pointer-events-none absolute bottom-0 left-0 h-px w-full opacity-0"
      />
    </div>
  )
}

/** Date-range filter panel (Figma 908:17681 fields, 908:17703 buttons). */
export function HistoryDateFilters({
  draft,
  onDraftChange,
  onClearAll,
  onApply,
}: {
  draft: HistoryDateRange
  onDraftChange: (next: HistoryDateRange) => void
  onClearAll: () => void
  onApply: () => void
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex w-full flex-col items-start gap-4">
        <DateField
          label="Start Date"
          value={draft.start}
          max={draft.end || undefined}
          onChange={(start) => onDraftChange({ ...draft, start })}
        />
        <DateField
          label="End Date"
          value={draft.end}
          min={draft.start || undefined}
          onChange={(end) => onDraftChange({ ...draft, end })}
        />
      </div>

      <div className="mt-auto flex w-full items-start gap-3 pt-6">
        <button
          type="button"
          onClick={onClearAll}
          className="flex h-12 min-w-px flex-1 items-center justify-center rounded-[100px] bg-[#262626] px-6 py-3 text-[16px] font-medium leading-[24px] text-white"
        >
          Clear all
        </button>
        <button
          type="button"
          onClick={onApply}
          className="flex h-12 min-w-px flex-1 items-center justify-center rounded-[100px] bg-white px-6 py-3 text-[16px] font-medium leading-[24px] text-[#111]"
        >
          Apply
        </button>
      </div>
    </div>
  )
}
