import React from 'react'

import worldIconUrl from 'url:../../../../assets/settings/icon-network-world.svg'
import radioOffUrl from 'url:../../../../assets/settings/radio-off.svg'
import radioOnUrl from 'url:../../../../assets/settings/radio-on.svg'
import { SettingsOptionRow } from './SettingsOptionRow'
import { SettingsPageHeader } from './SettingsPageHeader'

/** `preview` is testnet against the feature-preview latch-api (developer builds only). */
export type NetworkChoice = 'mainnet' | 'testnet' | 'preview'

type NetworkOption = { choice: NetworkChoice; title: string; subtitle: string }

const BASE_OPTIONS: NetworkOption[] = [
  { choice: 'mainnet', title: 'Public Network', subtitle: 'Mainnet for real transactions' },
  { choice: 'testnet', title: 'Testnet', subtitle: 'For testing and development' },
]

/**
 * Network (Figma 915:39565). Picking another option hands off to the switch confirmation;
 * the current one is a no-op. "Testnet · Feature preview" appears only when the build sets
 * `PLASMO_PUBLIC_LATCH_PREVIEW_API_URL` (a backend branch under test).
 */
export function NetworkScreen({
  surface,
  current,
  previewApiHost,
  onSelect,
  onBack,
}: {
  surface: 'popup' | 'sidepanel'
  current: NetworkChoice
  previewApiHost?: string | null
  onSelect: (choice: NetworkChoice) => void
  onBack: () => void
}) {
  const options: NetworkOption[] = previewApiHost
    ? [
        ...BASE_OPTIONS,
        {
          choice: 'preview',
          title: 'Testnet · Feature preview',
          subtitle: previewApiHost,
        },
      ]
    : BASE_OPTIONS
  return (
    <div
      className={[
        'flex h-full w-full min-h-0 flex-col overflow-y-auto bg-[#020202] px-6 pb-6',
        surface === 'sidepanel' ? 'pt-8' : 'pt-7',
      ].join(' ')}
    >
      <SettingsPageHeader title="Network" onBack={onBack} />

      <div
        className="mt-10 flex w-full flex-col items-start gap-[11px]"
        role="radiogroup"
        aria-label="Network"
      >
        {options.map((option) => {
          const selected = option.choice === current
          return (
            <button
              key={option.title}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => {
                if (!selected) onSelect(option.choice)
              }}
              className="w-full text-left"
            >
              <SettingsOptionRow
                iconUrl={worldIconUrl}
                title={option.title}
                subtitle={option.subtitle}
                trailing={
                  <img
                    src={selected ? radioOnUrl : radioOffUrl}
                    alt=""
                    className="block size-5 shrink-0"
                    aria-hidden
                  />
                }
              />
            </button>
          )
        })}
      </div>
    </div>
  )
}
