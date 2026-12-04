import React from 'react'

import checkTickUrl from 'url:../../../../assets/transaction-detail/icon-check-tick.svg'
import dotUrl from 'url:../../../../assets/transaction-detail/dot-4.svg'

const day = new Intl.DateTimeFormat(undefined, { day: '2-digit', month: '2-digit' })
const time = new Intl.DateTimeFormat(undefined, {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

type FlowStep = { label: string; done: boolean; at?: Date }

function StepTime({ at }: { at: Date }) {
  return (
    <span className="flex w-full items-center justify-center gap-1 whitespace-nowrap text-center text-[10px] font-normal leading-[18px] text-[#706f6f]">
      <span>{day.format(at)}</span>
      <img src={dotUrl} alt="" className="block size-1 shrink-0" aria-hidden />
      <span>{time.format(at)}</span>
    </span>
  )
}

/**
 * Initiated → Submitted → Confirmed (Figma 908:17861, connectors 908:17859/17860).
 * History rows are transactions already on the ledger, so the only real time is the
 * ledger close time; it shows under Confirmed. The other steps have no recorded time.
 */
export function TransactionDetailFlow({
  status,
  createdAt,
}: {
  status: 'completed' | 'pending'
  createdAt: string
}) {
  const at = new Date(createdAt)
  const confirmedAt = status === 'completed' && !Number.isNaN(at.getTime()) ? at : undefined
  const steps: FlowStep[] = [
    { label: 'Initiated', done: true },
    { label: 'Submitted', done: true },
    { label: 'Confirmed', done: status === 'completed', at: confirmedAt },
  ]

  return (
    <ol className="flex w-full items-start gap-3" aria-label="Transaction progress">
      {steps.map((step, i) => (
        <li
          key={step.label}
          className="relative flex min-w-0 flex-1 flex-col items-center gap-[14px]"
        >
          {i < steps.length - 1 ? (
            // Connector from this circle toward the next (76px in the 107px-wide Figma columns).
            <span
              className="absolute left-[calc(50%+13.5px)] top-4 h-1 w-[calc(100%-31px)] rounded-[18px] bg-gradient-to-r from-[#8bb101] to-[rgba(139,177,1,0)]"
              aria-hidden
            />
          ) : null}
          <span
            className={[
              'relative z-10 size-8 shrink-0 overflow-clip rounded-[40px] border-4 border-solid border-[rgba(118,177,1,0.24)] bg-[#76b101] shadow-[-1px_8px_12px_0px_rgba(126,126,126,0.1)]',
              step.done ? '' : 'opacity-40',
            ].join(' ')}
          >
            {step.done ? (
              <img
                src={checkTickUrl}
                alt=""
                className="absolute left-1/2 top-1/2 block size-5 -translate-x-1/2 -translate-y-1/2"
                aria-hidden
              />
            ) : null}
          </span>
          <span className="flex w-full flex-col items-center gap-[2px]">
            <span className="w-full text-center text-[14px] font-medium leading-[22px] text-white">
              {step.label}
            </span>
            {step.at ? <StepTime at={step.at} /> : null}
          </span>
        </li>
      ))}
    </ol>
  )
}
