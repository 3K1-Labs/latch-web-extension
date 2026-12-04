import React, { useState, type ClipboardEvent } from 'react'

import { OnboardingPillButton } from '../../onboarding/components/OnboardingPillButton'
import {
  SETTINGS_FIELD_CLASS,
  SETTINGS_FIELD_INPUT_CLASS,
  SettingsFormField,
} from '../settings/SettingsFormField'
import { FlowPage } from '../../components/page/FlowPage'
import { FlowEmptyCard, FlowError, FlowHint } from '../../components/page/flowUi'

export function AddExistingMultisigScreen({
  address,
  label,
  error,
  busy,
  onAddressChange,
  onLabelChange,
  onBack,
  onSubmit,
}: {
  address: string
  label: string
  error: string | null
  busy: boolean
  onAddressChange: (next: string) => void
  onLabelChange: (next: string) => void
  onBack: () => void
  onSubmit: () => void
}) {
  const [touched, setTouched] = useState(false)
  const trimmed = address.trim()
  const looksLikeContract = /^C[A-Z2-7]{55}$/.test(trimmed)
  const showFormatHint = touched && trimmed.length > 0 && !looksLikeContract
  const canSubmit = looksLikeContract && !busy

  return (
    <FlowPage
      title="Add Existing Multisig"
      intro="Paste the address of a Multisig wallet you already co-own"
      onBack={onBack}
      footer={
        <OnboardingPillButton disabled={!canSubmit} onClick={onSubmit}>
          {busy ? 'Checking…' : 'Continue'}
        </OnboardingPillButton>
      }
    >
      <div className="flex w-full shrink-0 flex-col gap-4">
        <SettingsFormField label="Wallet Address" htmlFor="existing-multisig-address">
          <div className={SETTINGS_FIELD_CLASS}>
            <input
              id="existing-multisig-address"
              value={address}
              inputMode="text"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              disabled={busy}
              onChange={(e) => onAddressChange(e.target.value.trim())}
              onBlur={() => setTouched(true)}
              onPaste={(e: ClipboardEvent<HTMLInputElement>) => {
                const text = e.clipboardData.getData('text/plain').trim()
                if (!text) return
                e.preventDefault()
                onAddressChange(text)
              }}
              placeholder="C…"
              className={SETTINGS_FIELD_INPUT_CLASS}
            />
          </div>
        </SettingsFormField>

        <SettingsFormField label="Wallet Name (Optional)" htmlFor="existing-multisig-label">
          <div className={SETTINGS_FIELD_CLASS}>
            <input
              id="existing-multisig-label"
              value={label}
              disabled={busy}
              onChange={(e) => onLabelChange(e.target.value)}
              placeholder="Multisig wallet"
              autoComplete="off"
              className={SETTINGS_FIELD_INPUT_CLASS}
            />
          </div>
        </SettingsFormField>

        {showFormatHint ? (
          <FlowHint>A Multisig wallet address starts with C and is 56 characters long.</FlowHint>
        ) : null}
        {error ? <FlowError>{error}</FlowError> : null}
      </div>

      <FlowEmptyCard>
        We check that this device is one of the wallet&apos;s signers before adding it. Adding a
        wallet does not grant you any new permissions.
      </FlowEmptyCard>
    </FlowPage>
  )
}
