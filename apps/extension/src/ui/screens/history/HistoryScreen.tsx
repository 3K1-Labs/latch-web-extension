import React, { useEffect, useMemo, useState } from 'react'

import { useAddressBookNameLookup } from '../../components/ActivityCard'
import { SectionCard } from '../../components/SectionCard'
import type { HistoryItemVm, HistorySectionVm } from '../../types/history'
import {
  EMPTY_DATE_RANGE,
  HistoryDateFilters,
  isWithinDateRange,
  type HistoryDateRange,
} from './HistoryDateFilters'
import { HistoryEmptyState } from './HistoryEmptyState'
import { HistoryFilterChips, type HistoryFilter } from './HistoryFilterChips'
import { HistoryHeader } from './HistoryHeader'
import { HistorySearchRow } from './HistorySearchRow'
import { HistorySectionList } from './HistorySectionList'

export type HistorySurface = 'popup' | 'sidepanel'

export function HistoryScreen({
  surface: _surface,
  sections,
  loading,
  error,
  onBack,
  onSelectItem,
  onFiltersOpenChange,
}: {
  surface: HistorySurface
  sections: HistorySectionVm[]
  loading?: boolean
  error?: string | null
  onBack: () => void
  onSelectItem?: (item: HistoryItemVm) => void
  /** Tells the shell the date-filter page is showing (it has no bottom nav in the design). */
  onFiltersOpenChange?: (open: boolean) => void
}) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<HistoryFilter>('all')
  const nameForAddress = useAddressBookNameLookup()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [dateRange, setDateRange] = useState<HistoryDateRange>(EMPTY_DATE_RANGE)
  const [draftRange, setDraftRange] = useState<HistoryDateRange>(EMPTY_DATE_RANGE)

  useEffect(() => {
    onFiltersOpenChange?.(filtersOpen)
  }, [filtersOpen, onFiltersOpenChange])
  // Leaving History must bring the bottom nav back.
  useEffect(() => () => onFiltersOpenChange?.(false), [onFiltersOpenChange])

  const openFilters = () => {
    setDraftRange(dateRange)
    setFiltersOpen(true)
  }

  const view = useMemo(() => {
    const q = query.trim().toLowerCase()
    return sections
      .map((s) => {
        const items = s.items.filter((it) => {
          const okFilter = filter === 'all' ? true : it.kind === filter
          const haystack = [
            it.asset,
            it.assetCode,
            it.transactionHash,
            it.from,
            it.to,
            nameForAddress(it.from) ?? '',
            nameForAddress(it.to) ?? '',
            it.swap ? `${it.swap.paid.assetCode} ${it.swap.received.assetCode}` : '',
          ]
          const okQuery = q.length === 0 || haystack.some((v) => v?.toLowerCase().includes(q))
          return okFilter && okQuery && isWithinDateRange(it.createdAt, dateRange)
        })
        return { ...s, items }
      })
      .filter((s) => s.items.length > 0)
  }, [sections, query, filter, nameForAddress, dateRange])

  // No history, or filters that match nothing: both show the empty state.
  const isEmpty = !loading && !error && view.length === 0

  return (
    <div className="flex min-h-0 flex-1 flex-col animate-screenIn">
      <HistoryHeader onBack={filtersOpen ? () => setFiltersOpen(false) : onBack} />
      <div className="mt-12">
        <HistorySearchRow
          value={query}
          onChange={setQuery}
          onFilterClick={filtersOpen ? () => setFiltersOpen(false) : openFilters}
        />
      </div>
      {filtersOpen ? (
        <div className="mt-[34px] flex min-h-0 flex-1 flex-col">
          <HistoryDateFilters
            draft={draftRange}
            onDraftChange={setDraftRange}
            onClearAll={() => {
              setDraftRange(EMPTY_DATE_RANGE)
              setDateRange(EMPTY_DATE_RANGE)
            }}
            onApply={() => {
              setDateRange(draftRange)
              setFiltersOpen(false)
            }}
          />
        </div>
      ) : (
        <>
          <div className="mt-3">
            <HistoryFilterChips active={filter} onChange={setFilter} />
          </div>

          <div
            className={[
              // The empty state sits 12px under the pills (Figma 897:32493); the list sits 40px under.
              isEmpty ? 'mt-3' : 'mt-10',
              'min-h-0 flex-1 overflow-auto pb-1',
            ].join(' ')}
          >
            {error && view.length > 0 ? (
              <SectionCard className="mb-3 text-center text-sm font-bold text-red-300">
                {error}
              </SectionCard>
            ) : null}
            {loading && view.length === 0 ? (
              <SectionCard className="text-center text-sm font-bold text-muted">
                Loading transactions…
              </SectionCard>
            ) : error && view.length === 0 ? (
              <SectionCard className="text-center text-sm font-bold text-red-300">
                {error}
              </SectionCard>
            ) : isEmpty ? (
              <HistoryEmptyState />
            ) : (
              <HistorySectionList sections={view} onSelectItem={onSelectItem} />
            )}
          </div>
        </>
      )}
    </div>
  )
}
