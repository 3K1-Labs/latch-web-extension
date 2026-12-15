import React, { useRef, useState } from 'react'

import cancelIconUrl from 'url:../../../../../assets/settings/icon-cancel.svg'
import userIconUrl from 'url:../../../../../assets/settings/icon-user.svg'
import type { WalletCardColor } from '../../../lib/accountCustomization'
import { SettingsPageHeader } from '../SettingsPageHeader'
import { ACCOUNT_NAME_MAX_LENGTH } from './AccountNameScreen'
import { AvatarPicker, ColorSwatches } from './CustomisationControls'
import { WalletCard } from './WalletCard'

/** Preview card scale: 338.882 / 372 (Figma 1713:22973 vs 915:38739). */
const PREVIEW_SCALE = 338.882 / 372

/** Customisation (Figma 915:38946). Every change applies straight away. */
export function CustomisationScreen({
  surface,
  accountName,
  accountAddress,
  color,
  avatarUrl,
  onChangeColor,
  onPickAvatar,
  onSaveName,
  onBack,
}: {
  surface: 'popup' | 'sidepanel'
  accountName: string
  accountAddress: string
  color: WalletCardColor
  avatarUrl?: string
  onChangeColor: (next: WalletCardColor) => void
  onPickAvatar: (file: File) => void
  onSaveName: (name: string) => void
  onBack: () => void
}) {
  const [previewOpen, setPreviewOpen] = useState(true)
  const [name, setName] = useState(accountName)
  const savedRef = useRef(accountName.trim())
  const nameRef = useRef<HTMLInputElement>(null)

  const commitName = () => {
    const next = name.trim()
    if (!next) {
      setName(savedRef.current)
      return
    }
    if (next === savedRef.current) return
    savedRef.current = next
    onSaveName(next)
  }

  return (
    <div
      className={[
        'flex h-full w-full min-h-0 flex-col overflow-y-auto bg-[#020202] px-6 pb-6',
        surface === 'sidepanel' ? 'pt-8' : 'pt-7',
      ].join(' ')}
    >
      <SettingsPageHeader
        title="Customisation"
        onBack={() => {
          commitName()
          onBack()
        }}
      />

      {previewOpen ? (
        <div className="mt-10 flex w-full shrink-0 flex-col items-end gap-[15px] rounded-[24px] border border-solid border-[#1a1a1a] bg-[#0f0f0f] p-4">
          <button
            type="button"
            onClick={() => setPreviewOpen(false)}
            className="flex shrink-0 items-center gap-[6px] rounded-[67px] bg-[#1a1a1a] px-3 py-2"
            aria-label="Hide wallet preview"
          >
            <span className="whitespace-nowrap text-[12px] font-normal leading-3 tracking-[0.12px] text-[#706f6f]">
              Wallet Preview
            </span>
            <img src={cancelIconUrl} alt="" className="block size-[14px] shrink-0" aria-hidden />
          </button>
          <WalletCard
            color={color}
            name={name.trim() || accountName}
            address={accountAddress}
            avatarUrl={avatarUrl}
            scale={PREVIEW_SCALE}
          />
        </div>
      ) : null}

      <div
        className={[
          'flex w-full flex-col items-start gap-9',
          previewOpen ? 'mt-[38.5px]' : 'mt-10',
        ].join(' ')}
      >
        <div className="flex w-full shrink-0 flex-col items-start gap-3">
          <div className="flex w-full max-w-[344px] items-start justify-between whitespace-nowrap text-[14px] font-medium leading-[22px]">
            <span className="text-white">Add Image</span>
            <span className="text-right text-[#706f6f]">(Optional)</span>
          </div>
          <AvatarPicker avatarUrl={avatarUrl} onPick={onPickAvatar} />
        </div>

        <div className="flex w-full shrink-0 flex-col items-start gap-3">
          <label
            htmlFor="customisation-name"
            className="w-full text-[14px] font-medium leading-[22px] text-white"
          >
            Name Wallet
          </label>
          <div className="flex h-12 w-full items-center gap-[10px] overflow-clip rounded-[40px] bg-[#0f0f0f] pl-[22px] pr-5">
            <img src={userIconUrl} alt="" className="block size-4 shrink-0" aria-hidden />
            <input
              id="customisation-name"
              ref={nameRef}
              type="text"
              value={name}
              maxLength={ACCOUNT_NAME_MAX_LENGTH}
              onChange={(e) => setName(e.target.value)}
              onBlur={commitName}
              onKeyDown={(e) => {
                if (e.key === 'Enter') nameRef.current?.blur()
              }}
              className="h-[22px] min-w-0 flex-1 bg-transparent text-[16px] font-normal leading-[22px] tracking-[0.16px] text-white outline-none"
            />
          </div>
        </div>

        <div className="flex w-full shrink-0 flex-col items-start gap-4">
          <p className="w-full text-[14px] font-medium leading-[22px] text-white">Choose a Color</p>
          <ColorSwatches value={color} onChange={onChangeColor} />
        </div>
      </div>
    </div>
  )
}
