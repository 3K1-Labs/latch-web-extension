import React from 'react'

import pasteIconUrl from 'url:../../../../assets/send/icon-paste.svg'

/** Recipient address pill with paste button (Figma 908:18938). */
export function SendRecipientAddressField({
  value,
  onChange,
  onKeyDown,
}: {
  value: string
  onChange: (next: string) => void
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>
}) {
  const inputRef = React.useRef<HTMLInputElement>(null)

  const paste = async () => {
    try {
      const text = (await navigator.clipboard.readText()).trim()
      if (text) {
        onChange(text)
        return
      }
    } catch {
      // No clipboardRead permission: fall through so the user can paste with the keyboard.
    }
    inputRef.current?.focus()
  }

  return (
    <div className="flex h-12 w-full shrink-0 items-center gap-[10px] overflow-clip rounded-[40px] bg-[#0f0f0f] pl-5 pr-4">
      <button
        type="button"
        onClick={() => void paste()}
        className="size-4 shrink-0"
        aria-label="Paste address"
      >
        <img src={pasteIconUrl} alt="" className="block size-4" aria-hidden />
      </button>
      <input
        ref={inputRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder="Recipient Address"
        aria-label="Recipient address"
        spellCheck={false}
        autoComplete="off"
        className="h-[22px] min-w-0 flex-1 bg-transparent text-[14px] font-normal leading-[22px] tracking-[0.14px] text-white outline-none placeholder:text-[#706f6f]"
      />
    </div>
  )
}
