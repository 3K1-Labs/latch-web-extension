import React from 'react'

import { SettingsPageHeader } from '../../screens/settings/SettingsPageHeader'

/**
 * Page frame shared by the multisig and signer screens (Figma 932:36287): header, content 40px below it
 * (scrolls when it does not fit), actions pinned to the bottom. Page padding comes from the shell.
 */
export function FlowPage({
  title,
  intro,
  onBack,
  rightAction,
  footer,
  children,
}: {
  title: string
  /** Helper copy under the header (Add Funds style, 912:30790). */
  intro?: React.ReactNode
  onBack?: () => void
  /** Optional 40px control on the right of the header. */
  rightAction?: React.ReactNode
  footer?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col">
      {onBack ? (
        <SettingsPageHeader title={title} onBack={onBack} rightAction={rightAction} />
      ) : (
        <h1 className="flex h-10 w-full shrink-0 items-center justify-center text-[18px] font-medium leading-[26px] text-white">
          {title}
        </h1>
      )}
      <div
        className={[
          'flex min-h-0 w-full flex-1 flex-col gap-6 overflow-y-auto',
          intro ? 'mt-[30px]' : 'mt-10',
        ].join(' ')}
      >
        {intro ? (
          <p className="shrink-0 text-[14px] font-normal leading-[22px] text-[#a09f9f]">{intro}</p>
        ) : null}
        {children}
      </div>
      {footer ? <div className="flex w-full shrink-0 flex-col gap-3 pt-4">{footer}</div> : null}
    </div>
  )
}
