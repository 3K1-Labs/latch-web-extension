// @vitest-environment jsdom
import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { MULTISIG_ROUTES } from '../../routing/routes'
import { CreateMultisigScreen } from './CreateMultisigScreen'

afterEach(cleanup)

const connectButton = () =>
  screen.getByRole('button', { name: /Continue|Creating/ }) as HTMLButtonElement

describe('CreateMultisigScreen', () => {
  it('needs a wallet name; purpose is optional', () => {
    const onContinue = vi.fn()
    render(<CreateMultisigScreen onBack={vi.fn()} onContinue={onContinue} />)
    expect(connectButton().disabled).toBe(true)
    fireEvent.change(screen.getByLabelText('Wallet Name'), { target: { value: ' Family Wallet ' } })
    fireEvent.click(connectButton())
    expect(onContinue).toHaveBeenCalledWith('Family Wallet', '')
  })

  it('cannot be submitted twice while the draft is being created', () => {
    const { rerender } = render(<CreateMultisigScreen onBack={vi.fn()} onContinue={vi.fn()} />)
    fireEvent.change(screen.getByLabelText('Wallet Name'), { target: { value: 'Family' } })
    rerender(<CreateMultisigScreen busy onBack={vi.fn()} onContinue={vi.fn()} />)
    expect(connectButton().disabled).toBe(true)
  })
})

describe('MULTISIG_ROUTES', () => {
  it('mounts the deploy failure page', () => {
    expect(MULTISIG_ROUTES).toContain('multisigDeployFailure')
  })
})
