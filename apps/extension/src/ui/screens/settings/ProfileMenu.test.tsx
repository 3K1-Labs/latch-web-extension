// @vitest-environment jsdom
import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { SettingsScreen } from '../SettingsScreen'

afterEach(cleanup)

const ADDRESS = 'CA7QYNF7SOWQ3GLR2BGMZEHXAVIRZA4KVWLTJJFC7MGXUA74P7UJ9XQ2'

function renderSettings(overrides: Partial<React.ComponentProps<typeof SettingsScreen>> = {}) {
  const props: React.ComponentProps<typeof SettingsScreen> = {
    surface: 'popup',
    accountName: 'Account 1',
    accountAddress: ADDRESS,
    accounts: [],
    biometricsEnabled: false,
    onChangeBiometricsEnabled: vi.fn(),
    networkLabel: 'Stellar Testnet',
    recentRecipients: [],
    knownNamesByAddress: {},
    developerModeEnabled: false,
    onDeveloperModeApplied: vi.fn(),
    onClose: vi.fn(),
    onLogout: vi.fn(),
    onOpenExplore: vi.fn(),
    onOpenHistory: vi.fn(),
    onOpenMultisigWallets: vi.fn(),
    ...overrides,
  }
  render(<SettingsScreen {...props} />)
  return props
}

describe('Profile menu', () => {
  it('shows the account and the menu items', () => {
    renderSettings()
    expect(screen.getByText('Account 1')).toBeTruthy()
    expect(screen.getByText('CA7Q...9XQ2')).toBeTruthy()
    for (const label of [
      'Profile',
      'Explore',
      'Multisig Wallets',
      'Policies',
      'History',
      'Settings',
      'Help & Support',
    ]) {
      expect(screen.getByText(label)).toBeTruthy()
    }
    // No screen exists yet for these two.
    expect(screen.getByText('Policies').closest('button')).toBeNull()
    expect(screen.getByText('Help & Support').closest('button')).toBeNull()
  })

  it('routes Explore, History and Multisig Wallets to the app', () => {
    const props = renderSettings()
    fireEvent.click(screen.getByText('Explore'))
    fireEvent.click(screen.getByText('History'))
    fireEvent.click(screen.getByText('Multisig Wallets'))
    expect(props.onOpenExplore).toHaveBeenCalled()
    expect(props.onOpenHistory).toHaveBeenCalled()
    expect(props.onOpenMultisigWallets).toHaveBeenCalled()
  })

  it('opens the settings list and goes back to the menu', () => {
    renderSettings()
    fireEvent.click(screen.getByText('Settings'))
    for (const label of [
      'My Accounts',
      'Address Book',
      'Recovery Phrase',
      'Allow Biometrics',
      'Signers',
      'Password',
      'Permissions',
      'Network',
      'Notifications',
      'Help & Support',
      'About Latch',
      'Log out',
    ]) {
      expect(screen.getByText(label)).toBeTruthy()
    }
    fireEvent.click(screen.getByLabelText('Back'))
    expect(screen.getByText('Policies')).toBeTruthy()
  })

  it('filters settings rows by search', () => {
    renderSettings()
    fireEvent.click(screen.getByText('Settings'))
    fireEvent.change(screen.getByLabelText('Search settings'), { target: { value: 'pass' } })
    expect(screen.getByText('Password')).toBeTruthy()
    expect(screen.queryByText('Address Book')).toBeNull()
    expect(screen.queryByText('Account')).toBeNull()
  })

  it('asks before logging out from the settings list', () => {
    renderSettings()
    fireEvent.click(screen.getByText('Settings'))
    fireEvent.click(screen.getByText('Log out'))
    expect(screen.getByRole('dialog')).toBeTruthy()
  })

  it('opens Account Information from Profile and returns to the menu', () => {
    renderSettings()
    fireEvent.click(screen.getByText('Profile'))
    expect(screen.getByText('Account Information')).toBeTruthy()
    fireEvent.click(screen.getByLabelText('Back'))
    expect(screen.getByText('Policies')).toBeTruthy()
  })

  it('Account Information shows the address and saves a changed wallet name', () => {
    const props = renderSettings({ onSaveAccountName: vi.fn() })
    fireEvent.click(screen.getByText('Profile'))

    expect(screen.getByText('CA7QYNF7...P7UJ9XQ2')).toBeTruthy()
    expect(screen.getByLabelText('Copy address')).toBeTruthy()
    const save = screen.getByRole('button', { name: 'Save Changes' }) as HTMLButtonElement
    expect(save.disabled).toBe(true)

    fireEvent.change(screen.getByLabelText('Wallet Name'), { target: { value: '  Savings  ' } })
    expect(save.disabled).toBe(false)
    fireEvent.click(save)

    expect(props.onSaveAccountName).toHaveBeenCalledWith('Savings')
    expect(screen.getByText('Policies')).toBeTruthy()
  })

  it('closes when the area right of the menu is tapped', () => {
    const props = renderSettings()
    fireEvent.click(screen.getByLabelText('Close menu'))
    expect(props.onClose).toHaveBeenCalled()
  })
})
