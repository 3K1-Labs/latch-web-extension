// @vitest-environment jsdom
import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../components/NewsCarousel', () => ({ NewsCarousel: () => null }))

import { ExploreScreen } from './ExploreScreen'
import { RECOMMENDED_DAPPS } from './recommendedDapps'

afterEach(cleanup)

describe('ExploreScreen', () => {
  it('lists every recommended dApp and no Trending section', () => {
    render(<ExploreScreen onBack={() => {}} />)
    expect(screen.getByRole('heading', { name: 'Explore' })).toBeTruthy()
    expect(screen.getByText('Recommended dApps')).toBeTruthy()
    for (const dapp of RECOMMENDED_DAPPS) {
      expect(screen.getByText(dapp.name)).toBeTruthy()
    }
    expect(screen.queryByText('Trending')).toBeNull()
  })

  it('goes back from the header', () => {
    const onBack = vi.fn()
    render(<ExploreScreen onBack={onBack} />)
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it('filters dApps by search and shows an empty state', () => {
    render(<ExploreScreen onBack={() => {}} />)
    const search = screen.getByRole('textbox', { name: 'Search dApps' })
    fireEvent.change(search, { target: { value: 'aquarius' } })
    expect(screen.getByText('Aquarius')).toBeTruthy()
    expect(screen.queryByText('Scopuly')).toBeNull()
    fireEvent.change(search, { target: { value: 'zzz-no-match' } })
    expect(screen.getByText('No dApps match your search.')).toBeTruthy()
  })

  it('opens the dApp in a new tab', () => {
    const create = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('chrome', { ...(globalThis as { chrome?: object }).chrome, tabs: { create } })
    render(<ExploreScreen onBack={() => {}} />)
    const dapp = RECOMMENDED_DAPPS[0]!
    fireEvent.click(screen.getByRole('button', { name: new RegExp(dapp.name) }))
    expect(create).toHaveBeenCalledWith({ url: new URL(dapp.url).toString() })
    vi.unstubAllGlobals()
  })
})
