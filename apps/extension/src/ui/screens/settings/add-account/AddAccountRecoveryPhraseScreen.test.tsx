// @vitest-environment jsdom
import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useSeedPhraseWords } from '../../import-seed/useSeedPhraseWords'
import { AddAccountRecoveryPhraseScreen } from './AddAccountRecoveryPhraseScreen'

// Public BIP-39 test vector.
const PHRASE = `${'abandon '.repeat(11)}about`

function Harness({ onImport }: { onImport: () => void }) {
  const seed = useSeedPhraseWords()
  return (
    <AddAccountRecoveryPhraseScreen
      surface="popup"
      words={seed.words}
      onWordChange={seed.setWordAt}
      onPasteWords={seed.fillFromPaste}
      isValidPhrase={seed.isValid}
      onImportWallet={onImport}
      onBack={vi.fn()}
    />
  )
}

const importButton = () =>
  screen.getByRole('button', { name: 'Import Wallet' }) as HTMLButtonElement
const word = (n: number) => screen.getByLabelText(`Word ${n}`) as HTMLInputElement
const paste = (n: number, text: string) =>
  fireEvent.paste(word(n), { clipboardData: { getData: () => text } })

afterEach(cleanup)

describe('AddAccountRecoveryPhraseScreen', () => {
  it('shows 12 empty words and blocks Import', () => {
    render(<Harness onImport={vi.fn()} />)
    expect(screen.getAllByRole('textbox')).toHaveLength(12)
    expect(screen.getByText('12')).toBeTruthy()
    expect(importButton().disabled).toBe(true)
  })

  it('a full paste into any word fills all 12 and enables Import', () => {
    const onImport = vi.fn()
    render(<Harness onImport={onImport} />)
    paste(5, PHRASE)
    expect(word(1).value).toBe('abandon')
    expect(word(12).value).toBe('about')
    fireEvent.click(importButton())
    expect(onImport).toHaveBeenCalledTimes(1)
  })

  it('a partial paste starts at that word, and an invalid phrase stays blocked', () => {
    render(<Harness onImport={vi.fn()} />)
    paste(3, 'abandon about')
    expect(word(1).value).toBe('')
    expect(word(3).value).toBe('abandon')
    expect(word(4).value).toBe('about')
    paste(1, 'abandon '.repeat(12))
    expect(importButton().disabled).toBe(true)
    fireEvent.change(word(12), { target: { value: 'about' } })
    expect(importButton().disabled).toBe(false)
  })
})
