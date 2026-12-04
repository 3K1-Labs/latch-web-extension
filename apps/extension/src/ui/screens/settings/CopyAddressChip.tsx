import React from 'react'
import { Check } from 'lucide-react'

import copyIconUrl from 'url:../../../../assets/menu/icon-copy.svg'
import { useCopiedFlag } from '../../components/CopyIconButton'

/** 24px copy chip next to a truncated address (profile menu + settings account card). */
export function CopyAddressChip({ address }: { address: string }) {
  const { copied, markCopied } = useCopiedFlag()
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard
          .writeText(address)
          .then(markCopied)
          .catch(() => {})
      }}
      className="flex size-6 shrink-0 items-center justify-center overflow-clip rounded-[1083px] bg-[rgba(241,246,225,0.08)] p-[4.333px]"
      aria-label={copied ? 'Address copied' : 'Copy address'}
    >
      {copied ? (
        <Check className="size-4 text-[#8BB101]" strokeWidth={2} aria-hidden />
      ) : (
        <span className="relative size-4 shrink-0 overflow-clip">
          <span className="absolute inset-[12.5%]">
            <img
              src={copyIconUrl}
              alt=""
              className="absolute inset-[-6.25%] block size-auto max-w-none"
              aria-hidden
            />
          </span>
        </span>
      )}
    </button>
  )
}
