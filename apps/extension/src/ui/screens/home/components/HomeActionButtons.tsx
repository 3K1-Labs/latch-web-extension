import React from 'react'

import fundIconUrl from 'url:../../../../../assets/home/action-fund.svg'
import receiveIconUrl from 'url:../../../../../assets/home/action-receive.svg'
import sendIconUrl from 'url:../../../../../assets/home/action-send.svg'
import swapIconUrl from 'url:../../../../../assets/home/action-swap.svg'

type Action = {
  label: string
  iconUrl: string
  onClick?: () => void
  disabled?: boolean
  title?: string
}

/** Fund / Send / Receive / Swap row (Figma 895:22460). */
export function HomeActionButtons({
  onFund,
  onSend,
  onReceive,
  onSwap,
  swapDisabled,
}: {
  onFund?: () => void
  onSend?: () => void
  onReceive?: () => void
  onSwap?: () => void
  swapDisabled?: boolean
}) {
  const actions: Action[] = [
    { label: 'Fund', iconUrl: fundIconUrl, onClick: onFund },
    { label: 'Send', iconUrl: sendIconUrl, onClick: onSend },
    { label: 'Receive', iconUrl: receiveIconUrl, onClick: onReceive },
    {
      label: 'Swap',
      iconUrl: swapIconUrl,
      onClick: swapDisabled ? undefined : onSwap,
      disabled: swapDisabled,
      title: swapDisabled ? 'Swap not available for multisig wallets yet' : undefined,
    },
  ]

  return (
    <div className="flex w-full items-center justify-between">
      {actions.map((action) => (
        <button
          key={action.label}
          type="button"
          disabled={action.disabled}
          onClick={action.onClick}
          title={action.title}
          className="flex w-[66px] shrink-0 flex-col items-center gap-[9px] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span className="flex size-16 shrink-0 items-center justify-center overflow-clip rounded-full border border-solid border-[#1a1a1a] bg-[#0f0f0f]">
            <img src={action.iconUrl} alt="" className="block size-8 shrink-0" aria-hidden />
          </span>
          <span className="whitespace-nowrap text-center text-[14px] font-medium leading-[22px] text-[#706f6f]">
            {action.label}
          </span>
        </button>
      ))}
    </div>
  )
}
