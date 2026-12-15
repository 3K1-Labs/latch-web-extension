import React from 'react'

import backIconUrl from 'url:../../../assets/history/icon-back.svg'
import closeIconUrl from 'url:../../../assets/swap/icon-close.svg'

const roundButtonClass =
  'relative size-10 shrink-0 overflow-clip rounded-[40px] border-2 border-solid border-[#1a1a1a] bg-[#1a1a1a]'

/**
 * Transaction result layout (swap Figma 897:25005 / 897:25236, send 908:19712 / 908:20058):
 * back + close buttons, mascot 72px below the header, title and message, actions at the bottom.
 * The 72px gap and the mascot shrink together (in proportion) to fit the space left, so the
 * 520px popup column fits everything; the taller side panel gets the design sizes.
 */
export function ResultLayout({
  mascot,
  title,
  message,
  textGapClass,
  onBack,
  onClose,
  footer,
  footerPaddingClass = 'pb-9 pt-6',
}: {
  mascot: React.ReactNode
  title: string
  message: React.ReactNode
  /** Figma: 2.469px under the success title, 8px under the swap failure title. */
  textGapClass: string
  onBack: () => void
  onClose: () => void
  /** Bottom actions (primary button first). */
  footer: React.ReactNode
  /** Padding around the actions; two-action screens use less so the mascot keeps its room. */
  footerPaddingClass?: string
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto animate-screenIn">
      <div className="flex h-10 w-full shrink-0 items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className={`${roundButtonClass} shadow-[-1px_8px_12px_0px_rgba(177,177,177,0.12)]`}
          aria-label="Back"
        >
          <img
            src={backIconUrl}
            alt=""
            className="absolute left-1/2 top-1/2 block size-5 -translate-x-1/2 -translate-y-1/2"
            aria-hidden
          />
        </button>
        <button
          type="button"
          onClick={onClose}
          className={`${roundButtonClass} shadow-[-1px_8px_18.7px_0px_rgba(126,126,126,0.12)]`}
          aria-label="Close"
        >
          <img
            src={closeIconUrl}
            alt=""
            className="absolute left-1/2 top-1/2 block size-5 -translate-x-1/2 -translate-y-1/2"
            aria-hidden
          />
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col items-center">
        <div className="h-[72px] min-h-3 shrink" aria-hidden />
        <div className="flex h-[355px] min-h-[96px] w-full shrink translate-x-[0.5px] justify-center">
          {mascot}
        </div>
        <div
          className={[
            'mt-[4.939px] flex w-[346.958px] max-w-full shrink-0 flex-col items-center text-center',
            textGapClass,
          ].join(' ')}
        >
          <h1 className="w-full text-[24px] font-semibold leading-8 text-white">{title}</h1>
          {message}
        </div>
      </div>

      <div className={`w-full shrink-0 ${footerPaddingClass}`}>{footer}</div>
    </div>
  )
}

/** White primary action (Figma "Primary Buttons"). */
export function ResultPrimaryButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-[100px] bg-white px-6 py-3 text-[16px] font-medium leading-6 text-[#111]"
    >
      {label}
    </button>
  )
}
