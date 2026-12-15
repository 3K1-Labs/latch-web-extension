import React, { useEffect, useState } from 'react'

import stellarLogoUrl from 'url:../../../../assets/send/token-stellar.svg'
import stellarSummaryLogoUrl from 'url:../../../../assets/send/token-stellar-summary.png'

type AvatarSize = 'sm' | 'md' | 'lg'

const SIZE: Record<AvatarSize, { box: string; img: string; letter: string }> = {
  /** 20px — amount screen balance pill / token switcher (Figma 908:19354). */
  sm: { box: 'size-5', img: 'size-[18px]', letter: 'text-[10px]' },
  /** 40px — token list card (Figma 908:18872). */
  md: { box: 'size-10', img: 'size-[26px]', letter: 'text-[14px]' },
  /** 64px — summary hero (Figma 908:19685). */
  lg: { box: 'size-16', img: 'size-16', letter: 'text-[24px]' },
}

/** Round token logo. Native XLM uses the bundled Stellar marks from the design. */
export function SendTokenAvatar({
  code,
  issuer,
  iconUrl,
  size = 'md',
}: {
  code: string
  issuer?: string
  iconUrl?: string | null
  size?: AvatarSize
}) {
  const isNativeXlm = code.trim().toUpperCase() === 'XLM' && !issuer
  const src = iconUrl ?? null
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [src])
  const s = SIZE[size]

  if (isNativeXlm) {
    return (
      <img
        src={size === 'lg' ? stellarSummaryLogoUrl : stellarLogoUrl}
        alt=""
        className={`block shrink-0 rounded-full object-cover ${s.box}`}
        aria-hidden
      />
    )
  }

  return (
    <span
      className={`relative flex shrink-0 items-center justify-center overflow-clip rounded-full bg-[#121212] ${s.box}`}
    >
      {src && !failed ? (
        <img
          src={src}
          alt=""
          className={`object-contain ${s.img}`}
          onError={() => setFailed(true)}
          aria-hidden
        />
      ) : (
        <span className={`font-semibold leading-none text-white ${s.letter}`}>
          {(code.trim()[0] ?? '?').toUpperCase()}
        </span>
      )}
    </span>
  )
}
