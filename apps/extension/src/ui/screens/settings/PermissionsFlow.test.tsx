// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { PermissionsFlow } from './PermissionsFlow'

describe('PermissionsFlow', () => {
  const set = vi.fn().mockResolvedValue(undefined)

  beforeEach(() => {
    set.mockClear()
    vi.stubGlobal('chrome', { storage: { local: { get: vi.fn().mockResolvedValue({}), set } } })
  })
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('goes from the empty list through every step to a saved session', async () => {
    render(<PermissionsFlow surface="popup" onBackToSettings={vi.fn()} />)
    expect(screen.getByText('No Permissions Yet!')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Add permission' }))

    fireEvent.change(screen.getByLabelText('Session Name'), { target: { value: ' Blend ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))

    const next = screen.getByRole('button', { name: 'Continue' }) as HTMLButtonElement
    expect(next.disabled).toBe(true)
    fireEvent.click(screen.getByRole('radio', { name: '1 Week' }))
    fireEvent.change(screen.getByLabelText('Total Spending Limit'), { target: { value: '50' } })
    expect(next.disabled).toBe(true)
    fireEvent.click(screen.getByRole('checkbox', { name: /Swap Tokens/ }))
    expect(next.disabled).toBe(false)
    fireEvent.click(next)

    expect(screen.getByText('50 USDC')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Confirm & Create Key' }))
    expect(await screen.findByText('Session Created!')).toBeTruthy()
    expect(set).toHaveBeenCalledWith({
      'latch.sessionKeys': [
        expect.objectContaining({
          name: 'Blend',
          duration: '1 Week',
          spendingLimitAmount: '50',
          allowed: ['Swap'],
        }),
      ],
    })

    fireEvent.click(screen.getByRole('button', { name: 'New Permissions' }))
    expect(screen.getByText('Blend')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Learn how permissions work' }))
    expect(screen.getByRole('dialog', { name: 'How permissions work' })).toBeTruthy()
  })

  it('keeps the name and limits when going back, and starts clean next time', () => {
    render(<PermissionsFlow surface="popup" onBackToSettings={vi.fn()} />)
    const click = (role: string, name: string | RegExp) =>
      fireEvent.click(screen.getByRole(role, { name }))
    const value = (label: string) => (screen.getByLabelText(label) as HTMLInputElement).value

    click('button', 'Add permission')
    fireEvent.change(screen.getByLabelText('Session Name'), { target: { value: 'Blend' } })
    click('button', 'Continue')
    click('radio', '1 Day')
    fireEvent.change(screen.getByLabelText('Total Spending Limit'), { target: { value: '50' } })
    click('checkbox', /Transfer Tokens/)
    click('button', 'Continue')

    click('button', 'Back')
    expect(value('Total Spending Limit')).toBe('50')
    expect(screen.getByRole('radio', { name: '1 Day' }).getAttribute('aria-checked')).toBe('true')
    expect(
      screen.getByRole('checkbox', { name: /Transfer Tokens/ }).getAttribute('aria-checked')
    ).toBe('true')

    click('button', 'Back')
    expect(value('Session Name')).toBe('Blend')
    click('button', 'Continue')
    expect(value('Total Spending Limit')).toBe('50')

    click('button', 'Back')
    click('button', 'Back')
    click('button', 'Add permission')
    expect(value('Session Name')).toBe('')
  })

  it('lists every saved session', async () => {
    const saved = ['First', 'Second'].map((name) => ({
      id: name,
      name,
      duration: '1 Day',
      spendingLimitAmount: '5',
      spendingLimitCurrency: 'USDC',
      allowed: ['Swap'],
    }))
    vi.stubGlobal('chrome', {
      storage: {
        local: { get: vi.fn().mockResolvedValue({ 'latch.sessionKeys': saved }), set },
      },
    })
    render(<PermissionsFlow surface="popup" onBackToSettings={vi.fn()} />)
    expect(await screen.findByText('First')).toBeTruthy()
    expect(screen.getByText('Second')).toBeTruthy()
  })
})
