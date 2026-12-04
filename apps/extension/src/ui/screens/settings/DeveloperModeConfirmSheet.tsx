import React, { useState } from 'react'

import { BottomSheet } from '../../components/page/BottomSheet'
import { FlowError, SecondaryPillButton } from '../../components/page/flowUi'
import { friendlyError, sendToBackground } from '../../lib/backgroundClient'

/**
 * Network switch confirmation, shown as a bottom sheet over the Network screen. Same sheet,
 * pills and spacing as the other redesigned settings confirmations (e.g. Remove Signer).
 */
export function DeveloperModeConfirmSheet({
  isOpen,
  enabling,
  onClose,
  onApplied,
}: {
  isOpen: boolean
  enabling: boolean
  onClose: () => void
  onApplied: () => void | Promise<void>
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const close = () => {
    if (busy) return
    setError(null)
    onClose()
  }

  async function apply() {
    setBusy(true)
    setError(null)
    try {
      const res = await sendToBackground<{ enabled: boolean }, { enabled: boolean }>({
        type: 'SET_DEVELOPER_MODE',
        payload: { enabled: enabling },
      })
      if (!res.ok) throw new Error(friendlyError(res.error))
      await onApplied()
      setBusy(false)
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setBusy(false)
    }
  }

  return (
    <BottomSheet
      isOpen={isOpen}
      title={enabling ? 'Turn on developer mode?' : 'Turn off developer mode?'}
      onClose={close}
    >
      <p className="break-words text-center text-[16px] font-normal leading-6 text-[#706f6f]">
        Testnet funds have no value. Wallets on the other deployment stay hidden until you switch
        back.
      </p>
      {error ? (
        <div className="mt-4 text-center">
          <FlowError>{error}</FlowError>
        </div>
      ) : null}
      <div className="mt-[30px] flex w-full gap-3">
        <SecondaryPillButton
          className="!w-auto min-w-0 flex-1 !px-3"
          onClick={close}
          disabled={busy}
        >
          Cancel
        </SecondaryPillButton>
        <button
          type="button"
          onClick={() => void apply()}
          disabled={busy}
          className="flex h-12 min-w-0 flex-1 items-center justify-center whitespace-nowrap rounded-[100px] bg-white px-3 py-3 text-[16px] font-medium leading-6 text-[#111] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? 'Switching…' : enabling ? 'Turn on testnet' : 'Turn off testnet'}
        </button>
      </div>
    </BottomSheet>
  )
}
