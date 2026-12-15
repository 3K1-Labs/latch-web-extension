import React from 'react'
import { Check } from 'lucide-react'

import userAvatarUrl from 'url:../../../../../assets/icons/user.png'
import copyOutlineUrl from 'url:../../../../../assets/home/icon-copy-outline.svg'
import { useCopiedFlag } from '../../../components/CopyIconButton'
import { truncateMiddle } from '../../../lib/sendAddress'

/** Home header: avatar, account name, short address + copy (Figma 895:22443; no greeting or notifications button). */
export function HomeHeader({
  accountName,
  accountAddress,
  onOpenProfile,
  showPendingDot,
}: {
  accountName: string
  accountAddress?: string | null
  onOpenProfile: () => void
  showPendingDot?: boolean
}) {
  const { copied, markCopied } = useCopiedFlag()
  const address = accountAddress?.trim() ?? ''

  return (
    <div className="flex w-full items-center justify-between">
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={onOpenProfile}
          className="relative size-8 shrink-0 rounded-full bg-white"
          aria-label="Open profile settings"
        >
          <img
            src={userAvatarUrl}
            alt=""
            className="block size-full rounded-full object-cover"
            aria-hidden
          />
          {showPendingDot ? (
            <span className="pointer-events-none absolute right-0 top-0 translate-x-1/3 -translate-y-1/3">
              <span
                aria-hidden
                className="inline-flex h-2 w-2 rounded-full bg-primary animate-pulseDot"
              />
            </span>
          ) : null}
        </button>

        <div className="flex min-w-0 flex-col items-start gap-[2px]">
          <button
            type="button"
            onClick={onOpenProfile}
            className="max-w-full truncate text-left text-[12px] font-normal leading-[14px] tracking-[0.12px] text-[#a09f9f] opacity-70"
          >
            {accountName}
          </button>
          <div className="flex items-center gap-1">
            <span className="whitespace-nowrap text-[16px] font-medium leading-[24px] text-white">
              {address ? truncateMiddle(address, 4, 4) : '—'}
            </span>
            <button
              type="button"
              disabled={!address}
              onClick={() => {
                if (!address) return
                void navigator.clipboard.writeText(address).then(markCopied)
              }}
              className="relative size-4 shrink-0 disabled:opacity-30"
              aria-label={copied ? 'Copied' : 'Copy address'}
            >
              {copied ? (
                <Check className="size-4 text-[#FFC508]" strokeWidth={2} aria-hidden />
              ) : (
                <img
                  src={copyOutlineUrl}
                  alt=""
                  className="absolute left-[8.34%] top-[12.5%] block h-[80.28%] w-[83.33%]"
                  aria-hidden
                />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
