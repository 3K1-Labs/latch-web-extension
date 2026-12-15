import React from 'react'

import { FLOW_CARD_CLASS } from '../../components/page/flowUi'
import type { RuleView } from '../ruleDisplay'

function Badge({ tone, children }: { tone: 'green' | 'red' | 'grey'; children: React.ReactNode }) {
  const cls =
    tone === 'green'
      ? 'bg-[rgba(118,177,1,0.16)] text-[#8bb101]'
      : tone === 'red'
        ? 'bg-[rgba(234,71,30,0.12)] text-[#ea471e]'
        : 'bg-[#1a1a1a] text-[#a09f9f]'
  return (
    <span
      className={`shrink-0 whitespace-nowrap rounded-full px-2 text-[12px] font-medium leading-5 ${cls}`}
    >
      {children}
    </span>
  )
}

/** One rule in the Permissions list. Tapping opens its details (and actions, if any). */
export function RuleRow({ view, onOpen }: { view: RuleView; onOpen: () => void }) {
  const subtitle =
    view.limitLine ??
    (view.allowedFns.length > 0 ? view.allowedFns.join(', ') : null) ??
    (view.signers.length > 0 ? view.signers.map((s) => s.label).join(', ') : null)

  return (
    <button
      type="button"
      onClick={onOpen}
      className={`${FLOW_CARD_CLASS} flex flex-col gap-1 px-5 py-4 text-left`}
      aria-label={`${view.title}${view.target ? ` ${view.target}` : ''}, rule ${view.ruleId}`}
    >
      <span className="flex w-full items-center justify-between gap-3">
        <span className="min-w-0 truncate text-[16px] font-medium leading-6 text-white">
          {view.title}
          {view.target ? <span className="text-[#a09f9f]"> · {view.target}</span> : null}
        </span>
        {view.expired ? (
          <Badge tone="red">Expired</Badge>
        ) : view.purpose === 'unknown' ? (
          <Badge tone="grey">Read only</Badge>
        ) : view.expiresIn ? (
          <Badge tone="green">{view.expiresIn}</Badge>
        ) : null}
      </span>
      {subtitle ? (
        <span className="min-w-0 truncate text-[14px] font-normal leading-5 tracking-[0.14px] text-[#706f6f]">
          {subtitle}
        </span>
      ) : null}
    </button>
  )
}
