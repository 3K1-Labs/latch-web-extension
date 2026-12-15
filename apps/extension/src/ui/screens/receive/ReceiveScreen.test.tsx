// @vitest-environment jsdom
import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ReceiveScreen } from './ReceiveScreen'

const ADDRESS = 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC'

afterEach(cleanup)

describe('ReceiveScreen', () => {
  it('shows the truncated smart account address and a QR code', () => {
    const { container } = render(<ReceiveScreen address={ADDRESS} onBack={() => {}} />)
    expect(screen.getByText('Receive Token')).toBeTruthy()
    expect(screen.getByText('CDLZFC...HGCYSC')).toBeTruthy()
    expect(container.querySelector('svg')).toBeTruthy()
  })

  it('copies the full address', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, { clipboard: { writeText } })
    render(<ReceiveScreen address={ADDRESS} onBack={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Copy address' }))
    expect(writeText).toHaveBeenCalledWith(ADDRESS)
    expect(await screen.findByText('Copied')).toBeTruthy()
  })

  it('goes back', () => {
    const onBack = vi.fn()
    render(<ReceiveScreen address={ADDRESS} onBack={onBack} />)
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(onBack).toHaveBeenCalled()
  })
})
