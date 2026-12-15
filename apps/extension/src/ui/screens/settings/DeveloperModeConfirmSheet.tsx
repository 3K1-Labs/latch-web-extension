import React, { useState } from 'react'

import { BottomSheet } from '../../components/page/BottomSheet'
import { FlowError, SecondaryPillButton } from '../../components/page/flowUi'
import { friendlyError, sendToBackground } from '../../lib/backgroundClient'
import type { NetworkChoice } from './NetworkScreen'

const TITLES: Record<NetworkChoice, string> = {
  mainnet: 'Turn off developer mode?',
  testnet: 'Turn on developer mode?',
  preview: 'Use the feature preview backend?',
}

const ACTIONS: Record<NetworkChoice, string> = {
  mainnet: 'Turn off testnet',
  testnet: 'Turn on testnet',
  preview: 'Use preview',
}

/**
 * Network switch confirmation, shown as a bottom sheet over the Network screen. Same sheet,
 * pills and spacing as the other redesigned settings confirmations (e.g. Remove Signer).
 */
export function DeveloperModeConfirmSheet({
  isOpen,
  choice,
  previewApiHost,
  onClose,
  onApplied,
}: {
  isOpen: boolean
  choice: NetworkChoice
  previewApiHost?: string | null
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
      const res = await sendToBackground<
        { enabled: boolean; target?: 'staging' | 'preview' },
        { enabled: boolean }
      >({
        type: 'SET_DEVELOPER_MODE',
        payload:
          choice === 'mainnet'
            ? { enabled: false }
            : { enabled: true, target: choice === 'preview' ? 'preview' : 'staging' },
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
    <BottomSheet isOpen={isOpen} title={TITLES[choice]} onClose={close}>
      <p className="break-words text-center text-[16px] font-normal leading-6 text-[#706f6f]">
        {choice === 'preview'
          ? `Testnet against ${previewApiHost ?? 'the preview backend'}, a backend build under test. Testnet funds have no value.`
          : 'Testnet funds have no value. Wallets on the other deployment stay hidden until you switch back.'}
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
          {busy ? 'Switching…' : ACTIONS[choice]}
        </button>
      </div>
    </BottomSheet>
  )
}
