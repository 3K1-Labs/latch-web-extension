// @vitest-environment jsdom
import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { SettingsScreen } from '../SettingsScreen'

afterEach(cleanup)

function openSettings(overrides: Partial<React.ComponentProps<typeof SettingsScreen>> = {}) {
  const props: React.ComponentProps<typeof SettingsScreen> = {
    surface: 'popup',
    accountName: 'Account 1',
    accountAddress: 'CA7QYNF7SOWQ3GLR2BGMZEHXAVIRZA4KVWLTJJFC7MGXUA74P7UJ9XQ2',
    accounts: [],
    biometricsEnabled: false,
    onChangeBiometricsEnabled: vi.fn(),
    networkLabel: 'Stellar Testnet',
    recentRecipients: [],
    knownNamesByAddress: {},
    developerModeEnabled: true,
    onDeveloperModeApplied: vi.fn(),
    onClose: vi.fn(),
    onLogout: vi.fn(),
    ...overrides,
  }
  render(<SettingsScreen {...props} />)
  fireEvent.click(screen.getByText('Settings'))
  return props
}

describe('Network', () => {
  it('marks the current network and confirms before switching', () => {
    openSettings({ developerModeEnabled: true })
    fireEvent.click(screen.getByText('Network'))
    const testnet = screen.getByRole('radio', { name: /Testnet/ })
    const mainnet = screen.getByRole('radio', { name: /Public Network/ })
    expect(testnet.getAttribute('aria-checked')).toBe('true')
    expect(mainnet.getAttribute('aria-checked')).toBe('false')

    fireEvent.click(testnet)
    expect(screen.queryByText('Turn off developer mode?')).toBeNull()

    fireEvent.click(mainnet)
    expect(screen.getByText('Turn off developer mode?')).toBeTruthy()
    fireEvent.click(screen.getByText('Cancel'))
    expect(screen.getByRole('radio', { name: /Public Network/ })).toBeTruthy()
  })
})

describe('Help & Support', () => {
  it('shows chat and email support', () => {
    openSettings()
    fireEvent.click(screen.getByText('Help & Support'))
    expect(screen.getByText('Live Chat support')).toBeTruthy()
    expect(screen.getByText('support@latch.com')).toBeTruthy()
    expect(screen.getByLabelText('Copy support email')).toBeTruthy()
    fireEvent.click(screen.getByLabelText('Back'))
    expect(screen.getByText('Preferences')).toBeTruthy()
  })
})
