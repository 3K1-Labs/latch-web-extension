// @vitest-environment jsdom
import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { AddAccountChooseMethodScreen } from './AddAccountChooseMethodScreen'

function renderScreen(
  overrides: Partial<React.ComponentProps<typeof AddAccountChooseMethodScreen>> = {}
) {
  const props: React.ComponentProps<typeof AddAccountChooseMethodScreen> = {
    surface: 'popup',
    selected: null,
    onSelect: vi.fn(),
    onContinue: vi.fn(),
    onBack: vi.fn(),
    ...overrides,
  }
  render(<AddAccountChooseMethodScreen {...props} />)
  return props
}

afterEach(cleanup)

describe('AddAccountChooseMethodScreen', () => {
  it.each([
    [/Existing passkey/, 'passkey'],
    [/Create passkey/, 'createPasskey'],
    [/Recovery phrase/, 'recoveryPhrase'],
  ])('selects %s', (name, method) => {
    const props = renderScreen()
    fireEvent.click(screen.getByRole('radio', { name }))
    expect(props.onSelect).toHaveBeenCalledWith(method)
  })

  it('blocks Continue until a method is selected', () => {
    const props = renderScreen()
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(props.onContinue).not.toHaveBeenCalled()
  })

  it('marks the selected method, continues and goes back', () => {
    const props = renderScreen({ selected: 'createPasskey' })
    expect(screen.getByRole('radio', { name: /Create passkey/ }).getAttribute('aria-checked')).toBe(
      'true'
    )
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(props.onContinue).toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(props.onBack).toHaveBeenCalled()
  })
})
