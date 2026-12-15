import React, { useState } from 'react'

import { OnboardingPillButton } from '../../onboarding/components/OnboardingPillButton'
import {
  SETTINGS_FIELD_CLASS,
  SETTINGS_FIELD_INPUT_CLASS,
  SettingsFormField,
} from '../settings/SettingsFormField'
import { SettingsPageHeader } from '../settings/SettingsPageHeader'
import { FlowError } from '../../components/page/flowUi'

/**
 * Create Multisig Wallet (Figma 932:36287). "Continue" (the design says "Connect Account") creates the draft and moves on
 * to adding owners. The design's field text is sample input; empty fields use placeholders.
 */
export function CreateMultisigScreen({
  error,
  busy = false,
  onBack,
  onContinue,
}: {
  error?: string | null
  busy?: boolean
  onBack: () => void
  onContinue: (walletName: string, purpose: string) => void
}) {
  const [walletName, setWalletName] = useState('')
  const [purpose, setPurpose] = useState('')
  const canContinue = walletName.trim().length > 0 && !busy

  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col">
      <SettingsPageHeader title="Create Multisig Wallet" onBack={onBack} />

      <form
        className="mt-10 flex min-h-0 flex-1 flex-col"
        onSubmit={(e) => {
          e.preventDefault()
          if (canContinue) onContinue(walletName.trim(), purpose.trim())
        }}
      >
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto">
          <SettingsFormField label="Wallet Name" htmlFor="multisig-wallet-name">
            <div className={SETTINGS_FIELD_CLASS}>
              <input
                id="multisig-wallet-name"
                type="text"
                value={walletName}
                onChange={(e) => setWalletName(e.target.value)}
                disabled={busy}
                placeholder="Name your wallet"
                autoComplete="off"
                className={SETTINGS_FIELD_INPUT_CLASS}
              />
            </div>
          </SettingsFormField>

          <SettingsFormField label="Purpose (Optional)" htmlFor="multisig-purpose">
            <div className={SETTINGS_FIELD_CLASS}>
              <input
                id="multisig-purpose"
                type="text"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                disabled={busy}
                placeholder="What will this wallet be used for?"
                autoComplete="off"
                className={SETTINGS_FIELD_INPUT_CLASS}
              />
            </div>
          </SettingsFormField>

          {error ? <FlowError>{error}</FlowError> : null}
        </div>

        <OnboardingPillButton type="submit" disabled={!canContinue} className="mt-4 shrink-0">
          {busy ? 'Creating…' : 'Continue'}
        </OnboardingPillButton>
      </form>
    </div>
  )
}
