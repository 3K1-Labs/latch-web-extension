import React from 'react'

import switchIconUrl from 'url:../../../../../assets/swap/icon-switch.svg'

/** Yellow switch button between the cards (Figma 895:24606): 40px, 22px icon rotated -90°. */
export function SwapSwitchButton({
  onClick,
  className = '',
}: {
  onClick: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Switch tokens"
      className={[
        'grid size-10 place-items-center overflow-clip rounded-[100px] bg-[#ffc508]',
        className,
      ].join(' ')}
    >
      <img src={switchIconUrl} alt="" className="block size-[22px] -rotate-90" aria-hidden />
    </button>
  )
}
