import React from 'react'

import chevronRightUrl from 'url:../../../../../assets/fund/icon-chevron-right.svg'
import dotSeparatorUrl from 'url:../../../../../assets/fund/dot-separator.svg'

/** Figma 1567:13420 / 1567:13427 — provider row: 40px icon disc, title, dot-separated details, chevron. */
export function FundOptionRow({
  icon,
  title,
  details,
  highlighted = false,
  disabled = false,
  onClick,
}: {
  icon: React.ReactNode
  title: string
  /** Rendered as one line, separated by the design's 4px dots. */
  details: string[]
  /** MoonPay row sits on the `input-box` surface (#0F0F0F); the receive row has none. */
  highlighted?: boolean
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={[
        'flex w-full items-start gap-[20px] rounded-[20px] px-[24px] py-[16px] text-left',
        highlighted ? 'bg-[#0f0f0f]' : '',
        disabled ? 'cursor-not-allowed opacity-50' : '',
      ].join(' ')}
    >
      <span className="relative flex size-[40px] shrink-0 items-center justify-center overflow-clip rounded-[1000px] bg-[#252525]">
        {icon}
      </span>
      <span className="flex min-w-0 flex-1 items-center gap-[6px] self-center">
        <span className="flex min-w-0 flex-1 flex-col items-start gap-[6px]">
          <span className="text-[16px] font-medium leading-[24px] text-white">{title}</span>
          {/* Figma rows are 372px wide; the 360px popup leaves ~178px here, so details
              wrap (segment by segment, then within a segment) instead of clipping. */}
          <span className="flex min-w-0 max-w-full flex-wrap items-center gap-x-[4px]">
            {details.map((detail, i) => (
              <React.Fragment key={detail}>
                {i > 0 ? (
                  <img
                    src={dotSeparatorUrl}
                    alt=""
                    width={4}
                    height={4}
                    className="block size-[4px] shrink-0"
                    aria-hidden
                  />
                ) : null}
                <span className="min-w-0 break-words text-[14px] font-normal leading-[20px] tracking-[0.14px] text-[#706f6f]">
                  {detail}
                </span>
              </React.Fragment>
            ))}
          </span>
        </span>
        <img
          src={chevronRightUrl}
          alt=""
          width={20}
          height={20}
          className="block size-[20px] shrink-0"
          aria-hidden
        />
      </span>
    </button>
  )
}
