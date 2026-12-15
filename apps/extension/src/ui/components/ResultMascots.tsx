import React from 'react'

import failureBadgeUrl from 'url:../../../assets/swap/mascot-failure-badge.svg'
import failureMascotUrl from 'url:../../../assets/swap/mascot-failure.svg'
import successMascotUrl from 'url:../../../assets/swap/mascot-success.svg'

/** Thumbs-up mascot (Figma "Success state", 355px). Fills the height its slot gives it. */
export function SuccessMascot() {
  return (
    <img
      src={successMascotUrl}
      alt=""
      className="block aspect-square h-full max-h-[355px] shrink-0"
      aria-hidden
    />
  )
}

/**
 * Grey mascot with the red ✕ bubble (Figma "error state", 334px). The bubble is placed in
 * percentages of the mascot box so it scales with it; each design places it slightly differently.
 */
export function FailureMascot({ badgeLeft, badgeTop }: { badgeLeft: string; badgeTop: string }) {
  return (
    // Luminosity blends with the page background (#020202), which turns the mascot grey.
    <div className="relative isolate aspect-square h-full max-h-[334px] shrink-0 bg-[#020202]">
      <img
        src={failureMascotUrl}
        alt=""
        className="block size-full mix-blend-luminosity"
        aria-hidden
      />
      <img
        src={failureBadgeUrl}
        alt=""
        className="absolute block h-[11.39%] w-[11.22%]"
        style={{ left: badgeLeft, top: badgeTop }}
        aria-hidden
      />
    </div>
  )
}
