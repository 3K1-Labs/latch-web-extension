import React from 'react'
import { Check, Trash2 } from 'lucide-react'

import copyIconUrl from 'url:../../../../../assets/accounts/icon-copy.svg'
import dotSeparatorUrl from 'url:../../../../../assets/accounts/dot-separator.svg'
import chevronUrl from 'url:../../../../../assets/menu/icon-chevron-down.svg'
import userAvatarUrl from 'url:../../../../../assets/icons/user.png'

import { useCopiedFlag } from '../../../components/CopyIconButton'

const MAX_STACKED_AVATARS = 3

function truncateAddress(address: string) {
  if (address.length <= 12) return address
  return `${address.slice(0, 4)}...${address.slice(-4)}`
}

/** 24px glass chip with the green copy glyph (Figma 932:26681). */
function CopyAddressChip({ address }: { address: string }) {
  const { copied, markCopied } = useCopiedFlag()
  const blocked = !address || address === '—'
  return (
    <button
      type="button"
      disabled={blocked}
      aria-label={copied ? 'Address copied' : 'Copy address'}
      onClick={(e) => {
        e.stopPropagation()
        if (blocked) return
        void navigator.clipboard.writeText(address).then(markCopied)
      }}
      className="flex size-6 shrink-0 items-center justify-center overflow-clip rounded-full bg-[rgba(241,246,225,0.08)] disabled:cursor-not-allowed"
    >
      {copied ? (
        <Check className="size-4 text-[#8bb101]" strokeWidth={2} aria-hidden />
      ) : (
        <img
          src={copyIconUrl}
          alt=""
          width={13.5}
          height={13.5}
          className="block h-[13.5px] w-[13.5px]"
          aria-hidden
        />
      )}
    </button>
  )
}

/** Co-owner stack for multisig rows (Figma 1745:16471): 24px discs overlapping by 9px. */
function CoOwnerAvatars({ count }: { count: number }) {
  const shown = Math.max(1, Math.min(count, MAX_STACKED_AVATARS))
  return (
    <span className="flex shrink-0 items-center" aria-hidden>
      {Array.from({ length: shown }, (_, i) => (
        <span
          key={i}
          className={[
            'relative size-6 shrink-0 overflow-clip rounded-full bg-[rgba(241,246,225,0.08)]',
            i < shown - 1 ? 'mr-[-9px]' : '',
          ].join(' ')}
        >
          <img
            src={userAvatarUrl}
            alt=""
            className="absolute inset-0 size-full rounded-full object-cover"
          />
        </span>
      ))}
    </span>
  )
}

/** Account card on My Accounts (Figma 932:26670 / 1745:16443). Tapping it switches account. */
export function MyAccountRow({
  name,
  address,
  isMultisig,
  coOwnerCount,
  avatarUrl,
  active,
  onSelect,
  onRemove,
}: {
  name: string
  address: string
  isMultisig: boolean
  coOwnerCount: number
  avatarUrl?: string
  active: boolean
  onSelect: () => void
  onRemove: () => void
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      aria-current={active ? 'true' : undefined}
      aria-label={`Switch to ${name}`}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onSelect()
        }
      }}
      className={[
        'flex w-full cursor-pointer items-start gap-3 rounded-[20px] border border-solid bg-[#0f0f0f] px-5 py-[14px] text-left outline-none',
        active ? 'border-[rgba(118,177,1,0.24)]' : 'border-transparent',
      ].join(' ')}
    >
      {!isMultisig ? (
        <span className="size-11 shrink-0 overflow-hidden rounded-[100px]">
          <img
            src={avatarUrl ?? userAvatarUrl}
            alt=""
            className="size-full object-cover"
            aria-hidden
          />
        </span>
      ) : null}

      <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
        <span className="flex w-full items-center justify-between gap-2">
          <span className="min-w-0 truncate text-[18px] font-medium leading-[26px] text-white">
            {name}
          </span>
          <span className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              aria-label={`Remove ${name}`}
              onClick={(e) => {
                e.stopPropagation()
                onRemove()
              }}
              className="inline-flex size-4 items-center justify-center text-[#706f6f] transition-colors hover:text-[#ea471e]"
            >
              <Trash2 className="size-4" strokeWidth={1.5} aria-hidden />
            </button>
            <img src={chevronUrl} alt="" className="block size-5 -rotate-90" aria-hidden />
          </span>
        </span>

        <span className="flex min-w-0 items-center gap-2">
          {isMultisig ? (
            <>
              <CoOwnerAvatars count={coOwnerCount} />
              <img
                src={dotSeparatorUrl}
                alt=""
                width={4}
                height={4}
                className="block size-1 shrink-0"
                aria-hidden
              />
            </>
          ) : null}
          <span className="whitespace-nowrap text-[14px] font-normal leading-[22px] text-[#706f6f]">
            {truncateAddress(address)}
          </span>
          <CopyAddressChip address={address} />
        </span>
      </span>
    </div>
  )
}
