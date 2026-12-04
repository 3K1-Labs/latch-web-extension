import React, { useMemo, useState } from 'react'

import { NewsCarousel } from '../../components/NewsCarousel'
import { HistoryHeader } from '../history/HistoryHeader'
import { ExploreSearchField } from './components/ExploreSearchField'
import { RecommendedDappCard } from './RecommendedDappCard'
import { RECOMMENDED_DAPPS } from './recommendedDapps'

/**
 * Explore tab (Figma 911:20965). The design's "Trending" section is left out until
 * latch-api has a trending feed — the Figma rows are placeholder data.
 * With the bottom nav archived, Explore is reached from Home, so it carries the same
 * back header as History.
 */
export function ExploreScreen({ onBack }: { onBack: () => void }) {
  const [query, setQuery] = useState('')

  const filteredDapps = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return RECOMMENDED_DAPPS
    return RECOMMENDED_DAPPS.filter(
      (dapp) => dapp.name.toLowerCase().includes(q) || dapp.description.toLowerCase().includes(q)
    )
  }, [query])

  const openDapp = (url: string) => {
    let safeUrl: URL
    try {
      safeUrl = new URL(url)
    } catch {
      return
    }
    // Only ever open https destinations — never javascript:, chrome:, etc.
    if (safeUrl.protocol !== 'https:') return
    void chrome.tabs.create({ url: safeUrl.toString() })
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0">
        <HistoryHeader onBack={onBack} title="Explore" />
      </div>

      <div className="mt-5">
        <ExploreSearchField value={query} onChange={setQuery} />
      </div>

      <div className="mt-6 flex min-h-0 flex-1 flex-col overflow-y-auto">
        <NewsCarousel className="w-full shrink-0 self-stretch" />

        <section className="mt-3 flex w-full flex-col gap-5 pl-[6px]">
          <h2 className="text-[16px] font-medium leading-[20px] tracking-[0.16px] text-white">
            Recommended dApps
          </h2>
          <div className="flex w-full flex-col gap-3">
            {filteredDapps.map((dapp) => (
              <RecommendedDappCard key={dapp.id} dapp={dapp} onOpen={openDapp} />
            ))}
            {filteredDapps.length === 0 ? (
              <p className="text-[14px] leading-[22px] text-[#706f6f]">
                No dApps match your search.
              </p>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  )
}
