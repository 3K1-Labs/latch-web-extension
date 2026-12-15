import React from 'react'

/** Status text in the activity card colours (green done, red failed, amber otherwise). */
export function MultisigProposalStatus({ status }: { status?: string }) {
  const value = status ?? 'pending'
  const color =
    value === 'executed'
      ? 'text-[#27c11f]'
      : value === 'failed' || value === 'cancelled'
        ? 'text-red-400'
        : 'text-[#ffbb2c]'
  return <span className={`shrink-0 capitalize ${color}`}>{value}</span>
}
