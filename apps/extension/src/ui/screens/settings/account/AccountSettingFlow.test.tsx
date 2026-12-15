// @vitest-environment jsdom
import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { SettingsScreen } from '../../SettingsScreen'

afterEach(cleanup)

const ADDRESS = 'CA7QYNF7SOWQ3GLR2BGMZEHXAVIRZA4KVWLTJJFC7MGXUA74P7UJ9XQ2'

function openAccountSetting(overrides: Partial<React.ComponentProps<typeof SettingsScreen>> = {}) {
  const props: React.ComponentProps<typeof SettingsScreen> = {
    surface: 'popup',
    accountName: 'Account 1',
    accountAddress: ADDRESS,
    accounts: [],
    activeAccountId: 'acc-1',
    biometricsEnabled: false,
    onChangeBiometricsEnabled: vi.fn(),
    networkLabel: 'Stellar Testnet',
    recentRecipients: [],
    knownNamesByAddress: {},
    developerModeEnabled: false,
    onDeveloperModeApplied: vi.fn(),
    onClose: vi.fn(),
    onLogout: vi.fn(),
    onSaveAccountName: vi.fn(),
    ...overrides,
  }
  render(<SettingsScreen {...props} />)
  fireEvent.click(screen.getByText('Settings'))
  fireEvent.click(screen.getByText('Account 1'))
  return props
}

describe('Account Setting', () => {
  it('opens from the settings account card with Account Name and Customisation only', () => {
    openAccountSetting()
    expect(screen.getByText('Account Setting')).toBeTruthy()
    expect(screen.getByText('Account Name')).toBeTruthy()
    expect(screen.getByText('Customisation')).toBeTruthy()
    expect(screen.queryByText('Recovery Phrase')).toBeNull()
    expect(screen.getByText('CA7QYN...UJ9XQ2')).toBeTruthy()
  })

  it('renames the account from Account Name on Enter', () => {
    const props = openAccountSetting()
    fireEvent.click(screen.getByText('Account Name'))
    const input = screen.getByLabelText('Account name')
    fireEvent.change(input, { target: { value: 'Savings' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    fireEvent.blur(input)
    expect(props.onSaveAccountName).toHaveBeenCalledTimes(1)
    expect(props.onSaveAccountName).toHaveBeenCalledWith('Savings')
  })

  it('does not save an empty name', () => {
    const props = openAccountSetting()
    fireEvent.click(screen.getByText('Account Name'))
    const input = screen.getByLabelText('Account name') as HTMLInputElement
    fireEvent.change(input, { target: { value: '   ' } })
    fireEvent.blur(input)
    expect(props.onSaveAccountName).not.toHaveBeenCalled()
    expect(input.value).toBe('Account 1')
  })

  it('picks a card color and hides the preview in Customisation', () => {
    openAccountSetting()
    fireEvent.click(screen.getByText('Customisation'))
    const yellow = screen.getByRole('radio', { name: '#FFBB2C' })
    expect(yellow.getAttribute('aria-checked')).toBe('false')
    fireEvent.click(yellow)
    expect(yellow.getAttribute('aria-checked')).toBe('true')
    fireEvent.click(screen.getByLabelText('Hide wallet preview'))
    expect(screen.queryByText('Wallet Preview')).toBeNull()
    fireEvent.click(screen.getByLabelText('Back'))
    expect(screen.getByText('Account Setting')).toBeTruthy()
  })
})
