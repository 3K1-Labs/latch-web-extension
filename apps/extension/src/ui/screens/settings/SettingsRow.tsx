import React from 'react'

import chevronUrl from 'url:../../../../assets/settings/icon-chevron.svg'

export type SettingsRowItem = {
  key: string
  label: string
  /** Icon inside the 32px circle: an asset URL (rendered at `iconClassName`, default 16px) or a node. */
  icon: string | React.ReactNode
  iconClassName?: string
  /** Grey value before the chevron (e.g. account count). */
  value?: React.ReactNode
  /** Replaces the chevron (e.g. a toggle). */
  trailing?: React.ReactNode
  onClick?: () => void
}

/** One settings row (Figma 914:38571): icon circle + 16px label, grey value + chevron on the right. */
export function SettingsRow({ item }: { item: SettingsRowItem }) {
  const content = (
    <>
      <span className="flex min-w-0 items-center gap-3">
        <span className="relative size-8 shrink-0 overflow-clip rounded-[100px] bg-[#1a1a1a]">
          {typeof item.icon === 'string' ? (
            <img
              src={item.icon}
              alt=""
              className={[
                'absolute left-1/2 top-1/2 block -translate-x-1/2 -translate-y-1/2',
                item.iconClassName ?? 'size-4',
              ].join(' ')}
              aria-hidden
            />
          ) : (
            <span className="absolute left-1/2 top-1/2 flex size-4 -translate-x-1/2 -translate-y-1/2 items-center justify-center">
              {item.icon}
            </span>
          )}
        </span>
        <span className="min-w-0 truncate text-[16px] font-normal leading-6 text-white">
          {item.label}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-2">
        {item.value != null ? (
          <span className="whitespace-nowrap text-[16px] font-normal leading-6 text-[#706f6f]">
            {item.value}
          </span>
        ) : null}
        {item.trailing ?? (
          <img src={chevronUrl} alt="" className="block size-5 shrink-0 -rotate-90" aria-hidden />
        )}
      </span>
    </>
  )
  const className = 'flex w-full shrink-0 items-center justify-between gap-3 text-left'

  // Rows with no screen yet render as designed but do nothing.
  if (!item.onClick) {
    return (
      <div className={className} aria-disabled="true">
        {content}
      </div>
    )
  }
  return (
    <button type="button" onClick={item.onClick} className={className}>
      {content}
    </button>
  )
}

/** Section (Figma 914:38568): 12px grey label above a rounded card of rows. */
export function SettingsGroup({ label, items }: { label?: string; items: SettingsRowItem[] }) {
  return (
    <section className="flex w-full shrink-0 flex-col items-start gap-3">
      {label ? (
        <h2 className="w-full text-[12px] font-medium leading-5 text-[#706f6f]">{label}</h2>
      ) : null}
      <div className="flex w-full flex-col items-start justify-center gap-4 rounded-2xl bg-[#0f0f0f] px-4 py-5">
        {items.map((item) => (
          <SettingsRow key={item.key} item={item} />
        ))}
      </div>
    </section>
  )
}
