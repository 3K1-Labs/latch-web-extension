import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'

import { LatchLoader } from './LatchLoader'

/** Dimmed, blurred page (`--background` #020202) behind the loader; the screen behind stays faintly visible. */
export function LoadingBackdrop({ children }: { children: ReactNode }) {
  return (
    <div className="absolute inset-0 flex latch-overlay-in flex-col items-center justify-center bg-[#020202]/60 px-6 backdrop-blur-[6px]">
      {children}
    </div>
  )
}

/**
 * The app's loading screen.
 *
 * - `screen` (default) covers the whole popup / side panel from anywhere in the tree. It is
 *   portalled so page padding, stacking and entrance transforms can't clip the backdrop.
 * - `contained` fills the nearest positioned ancestor (an onboarding card, or the LatchRoot
 *   shell, whose developer banner must stay above it).
 */
export function LoadingScreen({
  label,
  description,
  onCancel,
  placement = 'screen',
}: {
  label: string
  description?: string
  onCancel?: () => void
  placement?: 'screen' | 'contained'
}) {
  const content = (
    <LoadingBackdrop>
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col items-center gap-6 text-center motion-safe:animate-pop"
      >
        <LatchLoader />
        <div className="flex flex-col items-center gap-1">
          <p className="text-[16px] font-medium leading-6 text-white">{label}</p>
          {description ? (
            <p className="max-w-[280px] text-[14px] font-normal leading-[22px] text-[#a09f9f] [overflow-wrap:anywhere]">
              {description}
            </p>
          ) : null}
        </div>
      </div>
      {onCancel ? (
        <button
          type="button"
          onClick={onCancel}
          className="mt-6 flex h-10 items-center justify-center rounded-full bg-[#1a1a1a] px-6 text-[14px] font-medium leading-[22px] text-white"
        >
          Cancel
        </button>
      ) : null}
    </LoadingBackdrop>
  )

  if (placement === 'contained') return content

  return createPortal(<div className="fixed inset-0 z-[200]">{content}</div>, document.body)
}
