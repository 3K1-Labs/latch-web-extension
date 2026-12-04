import React from 'react'

import worldIconUrl from 'url:../../../../assets/settings/icon-network-world.svg'
import radioOffUrl from 'url:../../../../assets/settings/radio-off.svg'
import radioOnUrl from 'url:../../../../assets/settings/radio-on.svg'
import { SettingsOptionRow } from './SettingsOptionRow'
import { SettingsPageHeader } from './SettingsPageHeader'

type NetworkOption = { testnet: boolean; title: string; subtitle: string }

const OPTIONS: NetworkOption[] = [
  { testnet: false, title: 'Public Network', subtitle: 'Mainnet for real transactions' },
  { testnet: true, title: 'Testnet', subtitle: 'For testing and development' },
]

/**
 * Network (Figma 915:39565). Picking the other network hands off to the switch confirmation;
 * the current one is a no-op.
 */
export function NetworkScreen({
  surface,
  testnetEnabled,
  onSelect,
  onBack,
}: {
  surface: 'popup' | 'sidepanel'
  testnetEnabled: boolean
  onSelect: (testnet: boolean) => void
  onBack: () => void
}) {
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
        {OPTIONS.map((option) => {
          const selected = option.testnet === testnetEnabled
          return (
            <button
              key={option.title}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => {
                if (!selected) onSelect(option.testnet)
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
