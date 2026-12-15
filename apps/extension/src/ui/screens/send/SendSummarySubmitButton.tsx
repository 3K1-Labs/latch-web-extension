import React from 'react'

/** Primary white button (Figma 908:19579). */
export function SendSummarySubmitButton({
  loading,
  disabled = false,
  onSend,
  label = 'Send',
}: {
  loading: boolean
  disabled?: boolean
  onSend: () => void
  label?: string
}) {
  return (
    <button
      type="button"
      disabled={loading || disabled}
      onClick={onSend}
      className="flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-[100px] bg-white px-6 py-3 text-[16px] font-medium leading-6 text-[#111] disabled:cursor-not-allowed disabled:opacity-50"
    >
      {label}
    </button>
  )
}
