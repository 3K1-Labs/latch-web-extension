import React, { useMemo, useState } from 'react'

import { NewsCarousel } from '../components/NewsCarousel'
import type { BalanceChange24h } from '../hooks/usePortfolioAndHistory'
import type { HistoryItemVm } from '../types/history'
import { HomeActionButtons } from './home/components/HomeActionButtons'
import { HomeBalanceOverview } from './home/components/HomeBalanceOverview'
import { HomeHeader } from './home/components/HomeHeader'
import { HomeRecentActivity } from './home/components/HomeRecentActivity'

/** Home screen (Figma 895:13035). Section gaps follow the design: 36 / 24 / 36 / 40px. */
export function HomeScreen({
  accountName,
  accountAddress,
  onOpenSettings,
  onOpenHistory,
  onOpenSend,
  onOpenReceive,
  onOpenSwap,
  swapDisabled,
  onOpenFund,
  onSelectActivity,
  recentActivity,
  totalBalanceUsd,
  balanceChange24h,
  showPendingMultisigDot,
}: {
  accountName: string
  accountAddress?: string | null
  onOpenSettings: () => void
  onOpenHistory: () => void
  onOpenSend?: () => void
  onOpenReceive?: () => void
  onOpenSwap: () => void
  swapDisabled?: boolean
  onOpenFund?: () => void
  onSelectActivity?: (item: HistoryItemVm) => void
  recentActivity: HistoryItemVm[]
  totalBalanceUsd?: string | null
  balanceChange24h?: BalanceChange24h | null
  showPendingMultisigDot?: boolean
}) {
  const [hidden, setHidden] = useState(false)

  const recentItems = useMemo(() => recentActivity.slice(0, 4), [recentActivity])

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-auto">
      <HomeHeader
        accountName={accountName}
        accountAddress={accountAddress}
        onOpenProfile={onOpenSettings}
        showPendingDot={showPendingMultisigDot}
      />

      <div className="mt-9 flex justify-center">
        <HomeBalanceOverview
          totalBalanceUsd={totalBalanceUsd}
          change24h={balanceChange24h}
          hidden={hidden}
          onToggleHidden={() => setHidden((v) => !v)}
        />
      </div>

      <div className="mt-6">
        <HomeActionButtons
          onFund={onOpenFund}
          onSend={onOpenSend}
          onReceive={onOpenReceive}
          onSwap={onOpenSwap}
          swapDisabled={swapDisabled}
        />
      </div>

      <NewsCarousel className="mt-9 self-stretch" />

      <div className="mt-10">
        <HomeRecentActivity
          items={recentItems}
          onViewAll={onOpenHistory}
          onSelectItem={onSelectActivity}
        />
      </div>
    </div>
  )
}
