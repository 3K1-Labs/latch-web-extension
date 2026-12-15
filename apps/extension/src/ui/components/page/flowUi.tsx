import React from 'react'
import type { LucideIcon } from 'lucide-react'

import { useCopiedFlag } from '../CopyIconButton'

/** Surface used for cards across the redesigned settings screens. */
export const FLOW_CARD_CLASS =
  'w-full shrink-0 rounded-[20px] border border-solid border-[#1a1a1a] bg-[#0f0f0f]'

/** Grey section label with an optional control on the right. */
export function FlowSection({
  label,
  action,
  children,
}: {
  label: string
  action?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="flex w-full shrink-0 flex-col gap-3">
      <div className="flex w-full items-center justify-between gap-3">
        <h2 className="text-[14px] font-medium leading-[22px] text-[#706f6f]">{label}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

export function FlowEmptyCard({ children }: { children: React.ReactNode }) {
  return (
    <p
      className={`${FLOW_CARD_CLASS} px-5 py-4 text-[14px] font-normal leading-[22px] text-[#706f6f]`}
    >
      {children}
    </p>
  )
}

export function FlowError({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="w-full shrink-0 break-words text-[14px] leading-[22px] text-red-400">
      {children}
    </p>
  )
}

export function FlowHint({
  centered = false,
  children,
}: {
  centered?: boolean
  children: React.ReactNode
}) {
  return (
    <p
      className={[
        'w-full shrink-0 text-[12px] font-normal leading-5 text-[#706f6f]',
        centered ? 'text-center' : '',
      ].join(' ')}
    >
      {children}
    </p>
  )
}

/** Dark 48px pill (Receive's Share button, Figma 1104:21490). */
export function SecondaryPillButton({
  className = '',
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className={[
        'flex h-12 w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[100px] bg-[#1a1a1a] px-6 py-3 text-[16px] font-medium leading-6 text-white disabled:cursor-not-allowed disabled:opacity-50',
        className,
      ].join(' ')}
    >
      {children}
    </button>
  )
}

/** 40px disc with a green icon (Add Account sheet, Figma 932:26617). */
export function FlowIconDisc({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#1d1d1d]">
      <Icon className="size-5 text-[#76b101]" strokeWidth={2} aria-hidden />
    </span>
  )
}

/** Label / value row inside a details card (Figma 908:17892). */
export function FlowDetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex w-full items-center justify-between gap-3 py-2 text-[14px] leading-6 tracking-[0.28px]">
      <span className="shrink-0 font-normal text-[#706f6f]">{label}</span>
      <span className="flex min-w-0 items-center justify-end gap-2 text-right font-medium text-white">
        {children}
      </span>
    </div>
  )
}

export function FlowCopyButton({ text, label }: { text: string; label: string }) {
  const { copied, markCopied } = useCopiedFlag()
  return (
    <SecondaryPillButton
      className="!w-auto min-w-0 flex-1 !px-3"
      onClick={() => {
        void navigator.clipboard
          .writeText(text)
          .then(markCopied)
          .catch(() => {})
      }}
    >
      {copied ? 'Copied' : label}
    </SecondaryPillButton>
  )
}
