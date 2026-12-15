// @vitest-environment jsdom
import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { AddAccountCreateScreen } from './AddAccountCreateScreen'

function renderScreen(
  overrides: Partial<React.ComponentProps<typeof AddAccountCreateScreen>> = {}
) {
  const props: React.ComponentProps<typeof AddAccountCreateScreen> = {
    surface: 'popup',
    accountName: '',
    onAccountNameChange: vi.fn(),
    onPickAvatar: vi.fn(),
    creating: false,
    onBack: vi.fn(),
    onCreate: vi.fn(),
    ...overrides,
  }
  const { container } = render(<AddAccountCreateScreen {...props} />)
  return { props, container }
}

const createButton = () => screen.getByRole('button', { name: 'Create Smart Account' })

afterEach(cleanup)

describe('AddAccountCreateScreen', () => {
  it('blocks Create until a non-blank name is entered', () => {
    const { props } = renderScreen({ accountName: '   ' })
    fireEvent.click(createButton())
    expect(props.onCreate).not.toHaveBeenCalled()
    fireEvent.change(screen.getByLabelText('Account Name'), { target: { value: 'Savings' } })
    expect(props.onAccountNameChange).toHaveBeenCalledWith('Savings')
  })

  it('creates once named', () => {
    const { props } = renderScreen({ accountName: 'Savings' })
    fireEvent.click(createButton())
    expect(props.onCreate).toHaveBeenCalledTimes(1)
  })

  it('blocks Create while creating', () => {
    const { props } = renderScreen({ accountName: 'Savings', creating: true })
    fireEvent.click(createButton())
    expect(props.onCreate).not.toHaveBeenCalled()
    expect(screen.getByText('Creating Account...')).toBeTruthy()
  })

  it('hands the picked picture over', () => {
    const { props, container } = renderScreen()
    const file = new File(['x'], 'me.png', { type: 'image/png' })
    fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [file] } })
    expect(props.onPickAvatar).toHaveBeenCalledWith(file)
  })
})
