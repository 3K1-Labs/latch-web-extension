import React, { useEffect, useState } from 'react'

import { OnboardingPillButton } from '../../onboarding/components/OnboardingPillButton'
import {
  SETTINGS_FIELD_CLASS,
  SETTINGS_FIELD_INPUT_CLASS,
  SettingsFormField,
} from '../settings/SettingsFormField'
import { BottomSheet } from '../../components/page/BottomSheet'

export type AddOwnerModalStep = 'none' | 'pasteAddress'

function OwnerDetailsField({
  id,
  label,
  value,
  placeholder,
  onChange,
}: {
  id: string
  label: string
  value: string
  placeholder?: string
  onChange: (value: string) => void
}) {
  return (
    <SettingsFormField label={label} htmlFor={id}>
      <div className={SETTINGS_FIELD_CLASS}>
        <input
          id={id}
          type="text"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          spellCheck={false}
          autoComplete="off"
          className={SETTINGS_FIELD_INPUT_CLASS}
        />
      </div>
    </SettingsFormField>
  )
}

export function AddOwnerFlowModals({
  step,
  onClose,
  onAddOwner,
}: {
  step: AddOwnerModalStep
  onClose: () => void
  onAddOwner: (ownerName: string, address: string) => void
}) {
  const [ownerName, setOwnerName] = useState('')
  const [address, setAddress] = useState('')

  useEffect(() => {
    if (step !== 'pasteAddress') {
      setOwnerName('')
      setAddress('')
    }
  }, [step])

  const canAdd = ownerName.trim().length > 0 && address.trim().length > 0

  return (
    <BottomSheet isOpen={step === 'pasteAddress'} title="Add Owner" onClose={onClose}>
      <form
        className="flex w-full flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (canAdd) onAddOwner(ownerName.trim(), address.trim())
        }}
      >
        <p className="text-[14px] font-normal leading-[22px] text-[#a09f9f]">
          Paste a Stellar G-address for a co-owner.
        </p>
        <OwnerDetailsField
          id="owner-name"
          label="Owner Name"
          value={ownerName}
          placeholder="e.g., Alex"
          onChange={setOwnerName}
        />
        <OwnerDetailsField
          id="wallet-address"
          label="Wallet Address"
          value={address}
          placeholder="G..."
          onChange={setAddress}
        />
        <OnboardingPillButton type="submit" disabled={!canAdd} className="mt-4">
          Add Owner
        </OnboardingPillButton>
      </form>
    </BottomSheet>
  )
}
