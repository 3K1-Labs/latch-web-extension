import React, { useEffect } from 'react'
import { createPortal } from 'react-dom'

import { SettingsPageHeader } from '../../screens/settings/SettingsPageHeader'

/** Bottom sheet (Add Account, Figma 932:26605). Back, Escape and the backdrop close it. */
export function BottomSheet({
  isOpen,
  title,
  onClose,
  children,
}: {
  isOpen: boolean
  title: string
  onClose: () => void
  children: React.ReactNode
}) {
  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center">
      <button
        type="button"
        className="absolute inset-0 bg-[#121212]/90"
        aria-label="Close dialog"
        onClick={onClose}
      />
      <div
        className="relative z-10 max-h-full w-full overflow-x-clip overflow-y-auto rounded-[40px] bg-[#020202] px-6 pb-6 pt-[18px] animate-screenIn"
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <SettingsPageHeader title={title} onBack={onClose} />
        <div className="mt-[30px] flex w-full flex-col">{children}</div>
      </div>
    </div>,
    document.body
  )
}
