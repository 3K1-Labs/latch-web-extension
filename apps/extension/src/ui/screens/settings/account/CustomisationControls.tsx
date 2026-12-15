import React, { useRef } from 'react'

import userAvatarUrl from 'url:../../../../../assets/icons/user.png'
import checkIconUrl from 'url:../../../../../assets/settings/icon-check.svg'
import plusIconUrl from 'url:../../../../../assets/settings/icon-plus.svg'
import { WALLET_CARD_COLORS, type WalletCardColor } from '../../../lib/accountCustomization'

/** 140px avatar with the white "+" badge (Figma 915:39063); the badge opens a file picker. */
export function AvatarPicker({
  avatarUrl,
  onPick,
}: {
  avatarUrl?: string
  onPick: (file: File) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  return (
    <div className="relative size-[140px] shrink-0">
      <span className="absolute inset-0 overflow-hidden rounded-[1000px] bg-[#f3f3f3]">
        <img
          src={avatarUrl ?? userAvatarUrl}
          alt=""
          className="absolute size-full max-w-none rounded-[1000px] object-cover"
          aria-hidden
        />
      </span>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="absolute left-[107px] top-[92px] size-10 overflow-clip rounded-[100px] border-4 border-solid border-[#111] bg-white"
        aria-label="Add image"
      >
        <img
          src={plusIconUrl}
          alt=""
          className="absolute left-[2px] top-[2px] block size-7"
          aria-hidden
        />
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) onPick(file)
        }}
      />
    </div>
  )
}

/** Card color swatches (Figma 915:39077). Shrinks evenly when the row is narrower than 340px. */
export function ColorSwatches({
  value,
  onChange,
}: {
  value: WalletCardColor
  onChange: (next: WalletCardColor) => void
}) {
  return (
    <div className="flex w-full items-center gap-[10px]" role="radiogroup" aria-label="Card color">
      {WALLET_CARD_COLORS.map((color) => {
        const selected = color === value
        return (
          <button
            key={color}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={color}
            onClick={() => onChange(color)}
            className="relative aspect-square w-[48.426px] min-w-0 shrink"
          >
            <span
              className={[
                'absolute inset-0 rounded-full',
                selected ? 'border-2 border-solid border-[#1a1a1a]' : '',
              ].join(' ')}
              style={{ backgroundColor: color }}
            />
            {selected ? (
              <span className="absolute left-[35px] top-0 size-5 overflow-clip rounded-[100px] border-[1.5px] border-solid border-[#1a1a1a] bg-[#111]">
                <img
                  src={checkIconUrl}
                  alt=""
                  className="absolute left-1/2 top-1/2 block size-[14px] -translate-x-1/2 -translate-y-1/2"
                  aria-hidden
                />
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
