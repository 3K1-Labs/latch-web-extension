import React from 'react'

import arrowFilledUrl from 'url:../../../../../assets/home/icon-arrow-filled.svg'
import {
  ActivityCard,
  activitySubtitle,
  useAddressBookNameLookup,
} from '../../../components/ActivityCard'
import type { HistoryItemVm } from '../../../types/history'

/** Recent Activity header (Figma 895:22494) + empty state (895:22512) or activity cards (895:22954). */
export function HomeRecentActivity({
  items,
  onViewAll,
  onSelectItem,
}: {
  items: HistoryItemVm[]
  onViewAll: () => void
  onSelectItem?: (item: HistoryItemVm) => void
}) {
  const nameForAddress = useAddressBookNameLookup()

  return (
    <div className="flex w-full flex-col items-start">
      <div className="flex w-full items-center justify-between">
        <span className="whitespace-nowrap text-[16px] font-medium leading-[20px] tracking-[0.16px] text-white">
          Recent Activity
        </span>
        <button type="button" onClick={onViewAll} className="flex shrink-0 items-center gap-[6px]">
          <span className="whitespace-nowrap text-[14px] font-normal leading-[20px] tracking-[0.14px] text-[#706f6f]">
            View all
          </span>
          <img src={arrowFilledUrl} alt="" className="block h-5 w-[10px] shrink-0" aria-hidden />
        </button>
      </div>

      {items.length === 0 ? (
        <div className="mt-[68px] flex w-[182px] flex-col items-center gap-1 self-center text-center">
          <p className="w-full text-[16px] font-medium leading-[20px] tracking-[0.16px] text-white">
            No Activity Yet
          </p>
          <p className="w-full text-[14px] font-normal leading-[20px] tracking-[0.14px] text-[#706f6f]">
            Fund your wallet &amp; get started!
          </p>
        </div>
      ) : (
        <div className="mt-6 flex w-full flex-col items-start gap-1">
          {items.map((item) => (
            <ActivityCard
              key={item.id}
              item={item}
              subtitle={activitySubtitle(item, nameForAddress)}
              onClick={onSelectItem ? () => onSelectItem(item) : undefined}
            />
          ))}
        </div>
      )}
    </div>
  )
}
