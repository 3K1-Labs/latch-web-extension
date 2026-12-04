import { useRef } from 'react'

import cameraIconUrl from 'url:../../../../../assets/accounts/icon-camera.svg'

/**
 * Picture card on Create Account (Figma 932:29059): 92px card with the green camera chip.
 * The design has no picked state; the picture then replaces the chip at My Accounts' 44px.
 */
export function AccountPicturePicker({
  avatarUrl,
  disabled,
  onPick,
}: {
  avatarUrl?: string
  disabled: boolean
  onPick: (file: File) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        className="flex h-[92px] w-full shrink-0 items-center justify-center rounded-[14px] bg-[#0f0f0f] p-3"
        aria-label={avatarUrl ? 'Change account picture' : 'Add account picture'}
      >
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt=""
            className="block size-11 rounded-[100px] object-cover"
            aria-hidden
          />
        ) : (
          <span className="flex shrink-0 flex-col items-start overflow-clip rounded-[100px] bg-[#202020] p-[7px]">
            <img
              src={cameraIconUrl}
              alt=""
              className="block h-[16.315px] w-[18.847px] max-w-none"
              aria-hidden
            />
          </span>
        )}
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
    </>
  )
}
