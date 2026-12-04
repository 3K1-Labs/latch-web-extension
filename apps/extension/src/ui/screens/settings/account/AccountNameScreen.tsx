import React, { useRef, useState } from 'react'

import editIconUrl from 'url:../../../../../assets/settings/icon-edit.svg'
import { SettingsPageHeader } from '../SettingsPageHeader'

export const ACCOUNT_NAME_MAX_LENGTH = 32

/** Account Name (Figma 915:38787). Saves on Enter, blur, or Back when the name changed. */
export function AccountNameScreen({
  surface,
  accountName,
  onSave,
  onBack,
}: {
  surface: 'popup' | 'sidepanel'
  accountName: string
  onSave: (name: string) => void
  onBack: () => void
}) {
  const [value, setValue] = useState(accountName)
  const savedRef = useRef(accountName.trim())
  const inputRef = useRef<HTMLInputElement>(null)

  const commit = () => {
    const next = value.trim()
    if (!next) {
      setValue(savedRef.current)
      return
    }
    if (next === savedRef.current) return
    savedRef.current = next
    onSave(next)
  }

  return (
    <div
      className={[
        'flex h-full w-full min-h-0 flex-col overflow-y-auto bg-[#020202] px-6 pb-6',
        surface === 'sidepanel' ? 'pt-8' : 'pt-7',
      ].join(' ')}
    >
      <SettingsPageHeader
        title="Account Name"
        onBack={() => {
          commit()
          onBack()
        }}
      />

      <label className="mt-10 flex h-12 w-full shrink-0 items-center justify-end gap-[10px] overflow-clip rounded-[40px] border border-solid border-[#1a1a1a] bg-[#0f0f0f] px-5 py-3">
        <input
          ref={inputRef}
          type="text"
          value={value}
          maxLength={ACCOUNT_NAME_MAX_LENGTH}
          onChange={(e) => setValue(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') inputRef.current?.blur()
          }}
          aria-label="Account name"
          className="h-6 min-w-px flex-1 bg-transparent text-[16px] font-normal leading-6 text-white outline-none"
        />
        <img src={editIconUrl} alt="" className="block size-4 shrink-0" aria-hidden />
      </label>
    </div>
  )
}
