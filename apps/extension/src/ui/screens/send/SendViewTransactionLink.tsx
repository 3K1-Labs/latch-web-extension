import React from 'react'

import type { Network } from '@latch/types'

import { stellarExpertNetworkPath } from '../../lib/activeNetwork'

function stellarExpertTxUrl(hash: string, network: Network): string {
  const net = stellarExpertNetworkPath(network)
  return `https://stellar.expert/explorer/${net}/tx/${encodeURIComponent(hash)}`
}

/** Text button under "Back to Home" (Figma 908:20050). */
export function SendViewTransactionLink({
  hash,
  network = 'testnet',
  onView,
}: {
  hash: string
  network?: Network
  onView?: () => void
}) {
  return (
    <button
      type="button"
      onClick={() => {
        onView?.()
        window.open(stellarExpertTxUrl(hash, network), '_blank', 'noopener,noreferrer')
      }}
      className="flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-[100px] px-6 py-3 text-[16px] font-medium leading-6 text-white"
    >
      View Transaction
    </button>
  )
}
