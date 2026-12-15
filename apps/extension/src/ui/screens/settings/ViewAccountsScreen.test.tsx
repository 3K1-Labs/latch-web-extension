// @vitest-environment jsdom
import React from 'react'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('./add-account/AddAccountFlow', () => ({ AddAccountFlow: () => null }))

import { ViewAccountsScreen, type ViewAccountItem } from './ViewAccountsScreen'

const ACCOUNTS: ViewAccountItem[] = [
  { id: 'a1', name: 'theellajames', address: 'CAAAA1111222233334444XQ2A', mode: 'passkey' },
  { id: 'a2', name: 'visualsaint', address: 'CBBBB1111222233334444XQ2B', mode: 'passkey' },
  {
    id: 'm1',
    name: 'The Big 3',
    address: 'CCCCC1111222233334444XQ2C',
    mode: 'multisig',
    coOwnerCount: 3,
  },
]

function renderScreen(overrides: Partial<React.ComponentProps<typeof ViewAccountsScreen>> = {}) {
  const props: React.ComponentProps<typeof ViewAccountsScreen> = {
    surface: 'popup',
    accounts: ACCOUNTS,
    activeAccountId: 'a1',
    onBack: vi.fn(),
    onSelectAccount: vi.fn(),
    onAccountsChanged: vi.fn(),
    onGoHome: vi.fn(),
    onCreateMultisig: vi.fn(),
    onDeleteAccount: vi.fn().mockResolvedValue(undefined),
    onAddExistingMultisig: vi.fn(),
    ...overrides,
  }
  render(<ViewAccountsScreen {...props} />)
  return props
}

afterEach(cleanup)

describe('ViewAccountsScreen (My Accounts)', () => {
  it('lists accounts and marks the active one', () => {
    renderScreen()
    expect(screen.getByText('My Accounts')).toBeTruthy()
    const active = screen.getByRole('button', { name: 'Switch to theellajames' })
    expect(active.getAttribute('aria-current')).toBe('true')
    expect(
      screen.getByRole('button', { name: 'Switch to visualsaint' }).getAttribute('aria-current')
    ).toBeNull()
  })

  it('switches account on row tap', () => {
    const props = renderScreen()
    fireEvent.click(screen.getByRole('button', { name: 'Switch to visualsaint' }))
    expect(props.onSelectAccount).toHaveBeenCalledWith('a2')
  })

  it('copies without switching', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, { clipboard: { writeText } })
    const props = renderScreen()
    fireEvent.click(screen.getAllByRole('button', { name: 'Copy address' })[1]!)
    expect(writeText).toHaveBeenCalledWith(ACCOUNTS[1]!.address)
    expect(props.onSelectAccount).not.toHaveBeenCalled()
  })

  it('removes an account after confirmation without switching', async () => {
    const props = renderScreen()
    fireEvent.click(screen.getByRole('button', { name: 'Remove The Big 3' }))
    expect(props.onSelectAccount).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Yes, Remove' }))
    await waitFor(() => expect(props.onDeleteAccount).toHaveBeenCalledWith('m1'))
  })

  it('opens the Add Account sheet from the plus button and closes it with back', () => {
    renderScreen()
    fireEvent.click(screen.getByRole('button', { name: 'Add account' }))
    const sheet = screen.getByRole('dialog', { name: 'Add Account' })
    expect(sheet).toBeTruthy()
    fireEvent.click(within(sheet).getByRole('button', { name: 'Back' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('routes each Add Account option', () => {
    const props = renderScreen()
    fireEvent.click(screen.getByRole('button', { name: 'Add account' }))
    fireEvent.click(screen.getByRole('button', { name: /Create Multisig Wallet/ }))
    expect(props.onCreateMultisig).toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Add account' }))
    fireEvent.click(screen.getByRole('button', { name: /Add Existing Multisig Wallet/ }))
    expect(props.onAddExistingMultisig).toHaveBeenCalled()
  })
})
