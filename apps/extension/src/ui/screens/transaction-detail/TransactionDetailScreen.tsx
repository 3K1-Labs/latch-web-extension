import React from 'react'

import { ActivityTokenIcon } from '../../components/ActivityCard'
import type { TransactionDetailVm } from '../../types/transaction-detail'
import { HistoryHeader } from '../history/HistoryHeader'
import { TransactionDetailCard } from './TransactionDetailCard'
import { TransactionDetailFlow } from './TransactionDetailFlow'

export type TransactionDetailSurface = 'popup' | 'sidepanel'

function stellarExpertTxUrl(hash: string, network: 'testnet' | 'mainnet' = 'testnet'): string {
  const net = network === 'mainnet' ? 'public' : 'testnet'
  return `https://stellar.expert/explorer/${net}/tx/${encodeURIComponent(hash)}`
}

/** 56px in Figma; long amounts step down so they stay on one line in the popup. */
function amountSizeClass(amount: string): string {
  if (amount.length <= 7) return 'text-[56px] leading-[72px] tracking-[-1.4px]'
  if (amount.length <= 10) return 'text-[44px] leading-[56px] tracking-[-1.1px]'
  return 'text-[34px] leading-[44px] tracking-[-0.85px]'
}

/** Transaction details (Figma 908:17708). */
export function TransactionDetailScreen({
  surface: _surface,
  detail,
  network = 'testnet',
  onBack,
}: {
  surface: TransactionDetailSurface
  detail: TransactionDetailVm
  network?: 'testnet' | 'mainnet'
  onBack: () => void
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <HistoryHeader onBack={onBack} title="Transaction Details" />

      {/* Hero (908:17851): token icon, amount + code, USD value. */}
      <div className="mt-10 flex w-full shrink-0 flex-col items-center gap-4">
        <ActivityTokenIcon
          assetCode={detail.assetCode}
          iconUrl={detail.iconUrl}
          className="size-16 text-2xl"
        />
        <div className="flex w-full flex-col items-center">
          <p className="flex max-w-full items-baseline gap-1 whitespace-nowrap font-semibold text-white">
            <span className={['min-w-0 truncate', amountSizeClass(detail.amount)].join(' ')}>
              {detail.amount}
            </span>
            <span className="shrink-0 text-[16px] leading-[24px]">{detail.assetCode}</span>
          </p>
          {detail.amountUsd ? (
            <p className="text-center text-[16px] font-normal leading-[24px] tracking-[0.32px] text-[#706f6f]">
              {detail.amountUsd}
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-[55px] shrink-0">
        <TransactionDetailFlow status={detail.status} createdAt={detail.createdAt} />
      </div>

      <div className="mt-11 shrink-0">
        <TransactionDetailCard
          transactionHash={detail.transactionHash}
          explorerUrl={stellarExpertTxUrl(detail.transactionHash, network)}
          createdAt={detail.createdAt}
          from={detail.from}
          to={detail.to}
          networkLabel={detail.networkLabel}
        />
      </div>
    </div>
  )
}
