import React, { useState } from 'react'

import moonPayLogoUrl from 'url:../../../../assets/fund/moonpay-logo.png'
import walletIconUrl from 'url:../../../../assets/fund/icon-wallet.svg'

import { startMoonPayOnRamp } from '../../fund/startMoonPayOnRamp'
import { SettingsPageHeader } from '../settings/SettingsPageHeader'
import { FundOptionRow } from './components/FundOptionRow'

/** Add Funds (Figma 912:30790): MoonPay on-ramp or receive from another wallet. */
export function FundScreen({
  accountId,
  accountMode,
  passkeyCredentialId,
  surface,
  onBack,
  onOpenReceive,
}: {
  accountId: string
  accountMode: string
  passkeyCredentialId?: string
  surface: 'popup' | 'sidepanel'
  onBack: () => void
  onOpenReceive: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const onRampDisabled = accountMode === 'multisig'

  const onMoonPay = async () => {
    if (busy || onRampDisabled) return
    setError(null)
    setBusy(true)
    try {
      await startMoonPayOnRamp({ accountId, passkeyCredentialId, surface })
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  const moonPayDetails = onRampDisabled
    ? ['Not available for multisig wallets yet']
    : busy
      ? ['Opening MoonPay…']
      : ['Card & Bank transfer', '150+ Countries']

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <SettingsPageHeader
        title="Add Funds"
        onBack={() => {
          if (!busy) onBack()
        }}
      />

      <p className="mt-[30px] max-w-[332px] text-[14px] font-normal leading-[22px] text-[#a09f9f]">
        Choose a provider. Funds are routed to your smart account via a one-time memo.
      </p>

      <div className="mt-[30px] flex w-full flex-col gap-[20px]">
        <FundOptionRow
          highlighted
          icon={
            <img src={moonPayLogoUrl} alt="" className="size-[24px] object-cover" aria-hidden />
          }
          title="MoonPay"
          details={moonPayDetails}
          disabled={onRampDisabled || busy}
          onClick={() => void onMoonPay()}
        />
        <FundOptionRow
          icon={
            <img
              src={walletIconUrl}
              alt=""
              width={20}
              height={20}
              className="size-[20px]"
              aria-hidden
            />
          }
          title="Receive from another Wallet"
          details={['Add funds from your external wallet']}
          disabled={busy}
          onClick={onOpenReceive}
        />

        {error ? (
          <p className="text-[13px] font-normal leading-[1.4] text-red-400" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  )
}
