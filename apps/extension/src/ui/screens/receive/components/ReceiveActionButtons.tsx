import React from 'react'

import copyIconUrl from 'url:../../../../../assets/receive/icon-copy-dark.svg'
import shareIconUrl from 'url:../../../../../assets/receive/icon-share.svg'

import { useCopiedFlag } from '../../../components/CopyIconButton'

type NavigatorWithShare = Navigator & { share?: (data: { text: string }) => Promise<void> }

/** Figma 1104:21490 — Share (dark pill) + Copy (white pill), 48px tall, 12px gap. */
export function ReceiveActionButtons({ address }: { address: string }) {
  const { copied, markCopied } = useCopiedFlag()
  const disabled = !address

  const copy = () => {
    if (!address) return
    void navigator.clipboard.writeText(address).then(markCopied)
  }

  const share = () => {
    if (!address) return
    const nav = navigator as NavigatorWithShare
    if (nav.share) {
      // AbortError when the user dismisses the share sheet: nothing to do.
      void nav.share({ text: address }).catch(() => undefined)
      return
    }
    copy()
  }

  return (
    <div className="flex w-full shrink-0 items-center justify-center gap-[12px]">
      <button
        type="button"
        onClick={share}
        disabled={disabled}
        className="flex h-[48px] min-w-0 flex-1 items-center justify-center gap-[8px] rounded-[100px] bg-[#0f0f0f] px-[24px] py-[12px] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <img
          src={shareIconUrl}
          alt=""
          width={20}
          height={20}
          className="size-[20px] shrink-0"
          aria-hidden
        />
        <span className="whitespace-nowrap text-[16px] font-medium leading-[24px] text-white">
          Share
        </span>
      </button>
      <button
        type="button"
        onClick={copy}
        disabled={disabled}
        aria-label={copied ? 'Address copied' : 'Copy address'}
        className="flex h-[48px] min-w-0 flex-1 items-center justify-center gap-[8px] rounded-[100px] bg-white px-[24px] py-[12px] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span className="flex size-[20px] shrink-0 items-center justify-center" aria-hidden>
          <img
            src={copyIconUrl}
            alt=""
            width={17}
            height={17}
            className="block h-[17px] w-[17px]"
          />
        </span>
        <span className="whitespace-nowrap text-[16px] font-medium leading-[24px] text-[#111]">
          {copied ? 'Copied' : 'Copy'}
        </span>
      </button>
    </div>
  )
}
