import React, { useEffect, useState } from 'react'

import type { SwapTokenVm } from '../../../swap/swapVm'
import { tokenIconUrl } from './SwapTokenAvatar'

/** 20px round token icon (Figma 895:24574). Falls back to the symbol's first letter. */
export function SwapTokenIcon({ token }: { token: SwapTokenVm }) {
  const src = tokenIconUrl(token)
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [src])

  return (
    <span className="relative flex size-5 shrink-0 items-center justify-center overflow-hidden rounded-[1000px] bg-[#1a1a1a]">
      {src && !failed ? (
        <img
          src={src}
          alt=""
          className="absolute inset-0 size-full max-w-none rounded-[1000px] object-cover"
          onError={() => setFailed(true)}
          aria-hidden
        />
      ) : (
        <span className="text-[10px] font-medium leading-none text-white">
          {(token.symbol.trim()[0] ?? '?').toUpperCase()}
        </span>
      )}
    </span>
  )
}
