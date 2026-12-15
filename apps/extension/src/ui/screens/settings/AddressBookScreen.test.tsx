// @vitest-environment jsdom

import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

import { AddressBookScreen } from './AddressBookScreen'

const G1 = 'GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN7'
const G2 = 'GBRPYHIL2CI3FNQ4BXLFMNDLFJUNPU2HY3ZMFSHONUCEOASW7QC7OX2H'

function stubAddressBook(entries: unknown[]) {
  vi.stubGlobal('chrome', {
    storage: {
      local: {
        get: vi.fn(async () => ({ 'latch.addressBook': entries })),
        set: vi.fn(async () => {}),
      },
    },
  })
}

function renderScreen(recentRecipients: string[] = []) {
  return render(
    <AddressBookScreen
      surface="popup"
      networkLabel="Stellar Testnet"
      recentRecipients={recentRecipients}
      knownNamesByAddress={{ [G2]: 'My Wallet' }}
      onBack={() => {}}
    />
  )
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('AddressBookScreen', () => {
  it('lists saved addresses and recent recipients, and search filters both', async () => {
    stubAddressBook([{ id: '1', name: 'Ella Wallet', address: G1 }])
    renderScreen([G2])

    expect(await screen.findByText('Ella Wallet')).toBeTruthy()
    expect(screen.getAllByText('Address Book')).toHaveLength(2) // header + section title
    expect(screen.getByText('Most Recent')).toBeTruthy()
    expect(screen.getByText('My Wallet')).toBeTruthy()
    // Display-only rows: nothing to click.
    expect(screen.queryByRole('button', { name: /Ella Wallet/ })).toBeNull()

    fireEvent.change(screen.getByLabelText('Search for address'), { target: { value: 'ella' } })
    expect(screen.getByText('Ella Wallet')).toBeTruthy()
    expect(screen.queryByText('My Wallet')).toBeNull()
    expect(screen.queryByText('Most Recent')).toBeNull()

    fireEvent.change(screen.getByLabelText('Search for address'), { target: { value: 'zzz' } })
    expect(screen.getByText('No addresses match your search.')).toBeTruthy()
  })

  it('shows the empty state with no saved or recent addresses', async () => {
    stubAddressBook([])
    renderScreen()

    expect(await screen.findByText('Empty Address Book')).toBeTruthy()
    expect(screen.queryByLabelText('Search for address')).toBeNull()
  })

  it('"+" opens the add form, which saves once label and address are valid', async () => {
    stubAddressBook([])
    renderScreen()
    await screen.findByText('Empty Address Book')

    fireEvent.click(screen.getByRole('button', { name: 'Add address' }))
    expect(screen.getByText('Stellar Testnet')).toBeTruthy()
    const save = screen.getByRole('button', { name: 'Save Address' }) as HTMLButtonElement
    expect(save.disabled).toBe(true)

    fireEvent.change(screen.getByLabelText('Label'), { target: { value: 'Ella Wallet' } })
    fireEvent.change(screen.getByLabelText('Wallet Address'), {
      target: { value: 'not-an-address' },
    })
    expect(save.disabled).toBe(true)

    fireEvent.change(screen.getByLabelText('Wallet Address'), { target: { value: G1 } })
    expect(save.disabled).toBe(false)
    fireEvent.click(save)

    await waitFor(() =>
      expect(chrome.storage.local.set).toHaveBeenCalledWith({
        'latch.addressBook': [expect.objectContaining({ name: 'Ella Wallet', address: G1 })],
      })
    )
  })
})
