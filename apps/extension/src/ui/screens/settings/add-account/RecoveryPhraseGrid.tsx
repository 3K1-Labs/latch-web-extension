import type { ClipboardEvent } from 'react'

const WORD_COUNT = 12
const COLUMNS = 2
const ROW_STARTS = Array.from({ length: WORD_COUNT / COLUMNS }, (_, row) => row * COLUMNS)

/**
 * Recovery phrase word cards (Figma 1742:15101 empty, 1742:15152 filled): two per row, 8px
 * apart, rows 10px apart. The frames draw 10 cards; a phrase has 12. Rows are 50px and give
 * up a few pixels each in the popup.
 */
export function RecoveryPhraseGrid({
  words,
  onWordChange,
  onPasteWords,
}: {
  words: string[]
  onWordChange: (index: number, value: string) => void
  onPasteWords: (text: string, startIndex: number) => void
}) {
  const handlePaste = (e: ClipboardEvent<HTMLInputElement>, startIndex: number) => {
    const parts = e.clipboardData.getData('text/plain').trim().split(/\s+/).filter(Boolean)
    if (parts.length < 2) return
    e.preventDefault()
    onPasteWords(parts.join(' '), parts.length >= WORD_COUNT ? 0 : startIndex)
  }

  return (
    <div className="flex h-[350px] min-h-[290px] w-full shrink flex-col gap-[10px]">
      {ROW_STARTS.map((start) => (
        <div key={start} className="flex min-h-0 w-full flex-1 gap-2">
          {Array.from({ length: COLUMNS }, (_, offset) => {
            const index = start + offset
            return (
              <label
                key={index}
                className="flex h-full min-w-0 flex-1 cursor-text items-center gap-2 rounded-2xl border border-[#1a1a1a] bg-[#0f0f0f] px-[15px]"
              >
                <span className="w-5 shrink-0 text-[12px] font-normal leading-5 text-[#706f6f]">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <input
                  type="text"
                  value={words[index] ?? ''}
                  onChange={(e) => onWordChange(index, e.target.value)}
                  onPaste={(e) => handlePaste(e, index)}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  aria-label={`Word ${index + 1}`}
                  className="min-w-0 flex-1 bg-transparent text-[14px] font-medium leading-[22px] text-white outline-none"
                />
              </label>
            )
          })}
        </div>
      ))}
    </div>
  )
}
