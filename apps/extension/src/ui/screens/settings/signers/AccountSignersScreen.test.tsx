// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { AccountSignerRecord } from '@latch/types'

import { AccountSignersScreen } from './AccountSignersScreen'

const signers = [
  { credentialId: 'primary-credential', role: 'primary', status: 'active' },
  { credentialId: 'backup-credential', label: 'Laptop', role: 'backup', status: 'pending' },
] as AccountSignerRecord[]

function renderScreen(overrides: Partial<React.ComponentProps<typeof AccountSignersScreen>> = {}) {
  const props = {
    signers,
    loading: false,
    busyLabel: null,
    error: null,
    onBack: vi.fn(),
    onAddBackupPasskey: vi.fn(),
    onFinishSetup: vi.fn(),
    onRemoveSigner: vi.fn(),
    ...overrides,
  }
  render(<AccountSignersScreen {...props} />)
  return props
}

describe('AccountSignersScreen', () => {
  afterEach(cleanup)

  it('only offers removal for backups, and setup for pending ones', () => {
    const props = renderScreen()
    expect(screen.queryByRole('button', { name: 'Remove Wallet passkey' })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Remove Laptop' }))
    expect(props.onRemoveSigner).toHaveBeenCalledWith('backup-credential')

    fireEvent.click(screen.getByRole('button', { name: 'Finish setup' }))
    expect(props.onFinishSetup).toHaveBeenCalledWith('backup-credential')
  })

  it('offers verification with the error only when it can be re-run', () => {
    const onReverify = vi.fn()
    renderScreen({ error: 'Not proved.', onReverify })
    expect(screen.getByRole('alert').textContent).toBe('Not proved.')
    fireEvent.click(screen.getByRole('button', { name: 'Verify with your current passkey' }))
    expect(onReverify).toHaveBeenCalledOnce()
  })

  it('shows loading and empty states', () => {
    renderScreen({ signers: [], loading: true })
    expect(screen.getByText('Loading signers…')).toBeTruthy()
    cleanup()
    renderScreen({ signers: [] })
    expect(screen.getByText(/No passkeys are recorded/)).toBeTruthy()
  })
})
