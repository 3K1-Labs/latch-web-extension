import React from 'react'

import {
  ActivityCard,
  activitySubtitle,
  useAddressBookNameLookup,
} from '../../components/ActivityCard'
import type { HistoryItemVm, HistorySectionVm } from '../../types/history'

/** Date sections (Figma 897:32377): uppercase label, 16px gap, cards 4px apart, sections 40px apart. */
export function HistorySectionList({
  sections,
  onSelectItem,
}: {
  sections: HistorySectionVm[]
  onSelectItem?: (item: HistoryItemVm) => void
}) {
  const nameForAddress = useAddressBookNameLookup()

  return (
    <div className="flex w-full flex-col items-start gap-10">
      {sections.map((section) => (
        <section key={section.title} className="flex w-full flex-col items-start gap-4">
          <h2 className="w-full text-[12px] font-medium uppercase leading-[20px] text-[#706f6f]">
            {section.title}
          </h2>
          <div className="flex w-full flex-col items-start gap-1">
            {section.items.map((item) => (
              <ActivityCard
                key={item.id}
                item={item}
                subtitle={activitySubtitle(item, nameForAddress)}
                onClick={onSelectItem ? () => onSelectItem(item) : undefined}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
