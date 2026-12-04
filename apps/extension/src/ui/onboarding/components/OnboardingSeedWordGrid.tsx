import type { ClipboardEvent } from 'react'

const WORD_COUNT = 12
const COLUMNS = 2

/**
 * Figma word-card grid (845:24220 / filled 845:24279): two 181px cards per row, 8px apart,
 * rows 10px apart. An empty card shows "Word N" at 14px with a 12px index; once it holds a
 * word, the word is 18px and the index 14px.
 */
export function OnboardingSeedWordGrid({
  words,
  onWordChange,
  onPasteWords,
}: {
  words: string[]
  onWordChange: (index: number, value: string) => void
  onPasteWords: (text: string, startIndex: number) => void
}) {
  const rowStarts = Array.from({ length: WORD_COUNT / COLUMNS }, (_, row) => row * COLUMNS)

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>, startIndex: number) => {
    const parts = e.clipboardData.getData('text/plain').trim().split(/\s+/).filter(Boolean)
    if (parts.length < 2) return
    e.preventDefault()
    onPasteWords(parts.join(' '), parts.length >= WORD_COUNT ? 0 : startIndex)
  }

  return (
    <div className="flex flex-col items-start gap-[10px]">
      {rowStarts.map((start) => (
        <div key={start} className="flex items-center gap-2">
          {Array.from({ length: COLUMNS }, (_, offset) => {
            const index = start + offset
            const word = words[index] ?? ''
            const filled = word.length > 0
            return (
              <label
                key={index}
                className="flex h-[50px] w-[181px] shrink-0 cursor-text items-center gap-2 rounded-2xl border border-[#1a1a1a] bg-[#0f0f0f] px-4"
              >
                <span
                  className={[
                    'w-5 shrink-0 font-normal leading-5 text-[#706f6f]',
                    filled ? 'text-[14px]' : 'text-[12px]',
                  ].join(' ')}
                >
                  {String(index + 1).padStart(2, '0')}
                </span>
                <input
                  type="text"
                  value={word}
                  placeholder={`Word ${index + 1}`}
                  onChange={(e) => onWordChange(index, e.target.value)}
                  onPaste={(e) => handlePaste(e, index)}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  aria-label={`Word ${index + 1}`}
                  className={[
                    'min-w-0 flex-1 bg-transparent font-medium leading-[22px] text-white outline-none placeholder:text-white',
                    filled ? 'text-[18px]' : 'text-[14px]',
                  ].join(' ')}
                />
              </label>
            )
          })}
        </div>
      ))}
    </div>
  )
}
