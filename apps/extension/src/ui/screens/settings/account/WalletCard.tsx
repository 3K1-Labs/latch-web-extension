import React from 'react'
import { Check } from 'lucide-react'

import userAvatarUrl from 'url:../../../../../assets/icons/user.png'
import copyIconUrl from 'url:../../../../../assets/settings/card-copy.svg'
import linkIconUrl from 'url:../../../../../assets/settings/card-link.svg'
import textureUrl from 'url:../../../../../assets/settings/card-texture.png'
import { useCopiedFlag } from '../../../components/CopyIconButton'
import { truncateMiddle } from '../../../lib/sendAddress'

/**
 * Wallet card (Figma 915:38739, 372×185). `scale` shrinks every measurement for the
 * Customisation preview (1713:22973 is 338.882 wide → 0.911). Width follows the container;
 * height keeps the 372:185 ratio so the card also fits the 360px popup.
 */
export function WalletCard({
  color,
  name,
  address,
  avatarUrl,
  scale = 1,
}: {
  color: string
  name: string
  address: string
  avatarUrl?: string
  scale?: number
}) {
  const px = (n: number) => `${n * scale}px`
  const { copied, markCopied } = useCopiedFlag()
  const trimmed = address.trim()
  const hasAddress = trimmed.length > 0 && trimmed !== '—'

  return (
    <div
      className="relative aspect-[372/185] w-full shrink-0 overflow-clip"
      style={{ backgroundColor: color, borderRadius: px(26.632) }}
    >
      <img
        src={textureUrl}
        alt=""
        className="pointer-events-none absolute left-1/2 top-1/2 max-w-none object-cover opacity-[0.24] mix-blend-difference"
        style={{
          width: px(387),
          height: px(387),
          transform: `translate(calc(-50% - ${px(0.5)}), calc(-50% + ${px(1)}))`,
        }}
        aria-hidden
      />

      <div
        className="absolute flex items-center justify-between"
        style={{ left: px(18), right: px(18), top: px(22) }}
      >
        <span
          className="relative shrink-0 overflow-hidden rounded-full bg-[#413f3f]"
          style={{ width: px(31.071), height: px(31.071) }}
        >
          <img
            src={avatarUrl ?? userAvatarUrl}
            alt=""
            className="absolute size-full max-w-none object-cover"
            aria-hidden
          />
        </span>
        {hasAddress ? (
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard
                .writeText(trimmed)
                .then(markCopied)
                .catch(() => {})
            }}
            className="flex shrink-0 items-center justify-center rounded-full bg-[rgba(255,255,255,0.06)]"
            style={{ padding: `${px(8.877)} ${px(13.316)}` }}
            aria-label={copied ? 'Address copied' : 'Copy address'}
          >
            <span className="flex items-center justify-center" style={{ gap: px(4.439) }}>
              <span
                className="whitespace-nowrap text-right font-medium text-white"
                style={{
                  fontSize: px(11.097),
                  lineHeight: px(13.316),
                  letterSpacing: px(0.2219),
                }}
              >
                {truncateMiddle(trimmed, 6, 6)}
              </span>
              <span
                className="relative shrink-0 overflow-clip"
                style={{ width: px(13.316), height: px(13.316) }}
              >
                {copied ? (
                  <Check className="size-full text-white" strokeWidth={2} aria-hidden />
                ) : (
                  <span className="absolute inset-[16.67%_16.67%_12.5%_16.67%]">
                    <img
                      src={copyIconUrl}
                      alt=""
                      className="absolute inset-[-5.88%_-6.26%_-5.88%_-6.25%] block size-auto max-w-none"
                      aria-hidden
                    />
                  </span>
                )}
              </span>
            </span>
          </button>
        ) : null}
      </div>

      <div
        className="absolute flex items-center justify-between gap-3"
        style={{ left: px(17.75), right: px(45.025), bottom: px(21.874) }}
      >
        <span
          className="min-w-0 truncate font-medium text-white opacity-70"
          style={{ fontSize: px(13.316), lineHeight: px(13.316), letterSpacing: px(0.2663) }}
        >
          {name}
        </span>
        <img
          src={linkIconUrl}
          alt=""
          className="block shrink-0"
          style={{ width: px(18.489), height: px(9.861) }}
          aria-hidden
        />
      </div>
    </div>
  )
}
