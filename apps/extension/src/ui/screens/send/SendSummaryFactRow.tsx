import React from 'react'

/** Label / value row (Figma 908:19694). */
export function SendSummaryFactRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex w-full items-center justify-between gap-4 py-2 text-[16px] leading-6 tracking-[0.32px]">
      <span className="shrink-0 font-normal text-[#706f6f]">{label}</span>
      <span className="min-w-0 truncate text-right font-medium text-white">{value}</span>
    </div>
  )
}
