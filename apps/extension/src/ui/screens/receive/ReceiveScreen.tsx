import React from 'react'

import { SettingsPageHeader } from '../settings/SettingsPageHeader'
import { ReceiveActionButtons } from './components/ReceiveActionButtons'
import { ReceiveQrCard } from './components/ReceiveQrCard'

/**
 * Receive Token (Figma 1104:20847). One screen, no token picker: every token on a
 * smart account is received at the same `C…` address.
 */
export function ReceiveScreen({ address, onBack }: { address: string; onBack: () => void }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <SettingsPageHeader title="Receive Token" onBack={onBack} />

      <div className="mt-[74px] flex flex-col items-center gap-[12px]">
        <ReceiveQrCard address={address} />
        <p className="w-[241px] text-[12px] font-normal leading-[20px] text-[#706f6f]">
          Use this address to receive tokens on Stellar.
        </p>
      </div>

      <div className="mt-auto pt-4">
        <ReceiveActionButtons address={address} />
      </div>
    </div>
  )
}
