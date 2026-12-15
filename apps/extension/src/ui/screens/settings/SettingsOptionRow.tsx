import React from 'react'

/**
 * 64px option row shared by Network (Figma 915:39878) and Help & Support (915:40033):
 * 49×48 icon tile, medium title over a grey subtitle, optional trailing control.
 * Content spans 340px max so the trailing control lands where Figma puts it (270 + 50 gap + 20).
 */
export function SettingsOptionRow({
  iconUrl,
  title,
  subtitle,
  trailing,
}: {
  iconUrl: string
  title: string
  subtitle: React.ReactNode
  trailing?: React.ReactNode
}) {
  return (
    <div className="flex h-16 w-full max-w-[340px] shrink-0 items-center justify-between gap-3">
      <div className="flex min-w-0 items-start gap-3">
        <span className="relative h-12 w-[49px] shrink-0 rounded-xl bg-[#1a1a1a]">
          <img
            src={iconUrl}
            alt=""
            className="absolute left-[calc(50%+0.5px)] top-[calc(50%-0.5px)] block size-6 -translate-x-1/2 -translate-y-1/2"
            aria-hidden
          />
        </span>
        <span className="flex min-w-0 flex-col items-start gap-1 whitespace-nowrap">
          <span className="text-[16px] font-medium leading-6 text-white">{title}</span>
          <span className="flex min-w-0 items-center gap-2 text-[14px] font-normal leading-[1.34] tracking-[-0.28px] text-[#706f6f]">
            {subtitle}
          </span>
        </span>
      </div>
      {trailing}
    </div>
  )
}
