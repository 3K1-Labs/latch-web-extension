import '../style.css'

import { useCallback, useEffect, useState } from 'react'
import { startAuthentication, startRegistration } from '@simplewebauthn/browser'

import { PasskeyStepLayout } from '../ui/screens/settings/add-account/PasskeyStepLayout'
import {
  formatWebauthnBrowserError,
  prepareAuthenticationOptionsForGet,
  prepareRegistrationOptionsForCreate,
} from '../ui/webauthn/passkey'
import {
  passkeyBridgeStorageKey,
  publishPasskeyBridgeResult,
  type PasskeyBridgeStoredPayload,
} from '../ui/webauthn/passkeyBridge'

/**
 * Ceremony-only window for popup / side panel WebAuthn (see AGENTS.md, passkey-bridge).
 * Uses the redesigned passkey step (Figma 1741:14399) without a back button: the
 * background closes this window when the ceremony settles, and closing it early
 * cancels. Results never render here — they land in the wallet UI.
 */
export default function PasskeyBridgeTab() {
  const [payload, setPayload] = useState<PasskeyBridgeStoredPayload | null>(null)
  const [ticket, setTicket] = useState('')
  const [busy, setBusy] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    const raw = window.location.hash.replace(/^#/, '')
    const nextTicket = raw ? decodeURIComponent(raw) : ''
    if (!nextTicket) {
      setLoadError('Missing session. Close this window and try again from Latch.')
      return
    }
    setTicket(nextTicket)

    void (async () => {
      const key = passkeyBridgeStorageKey(nextTicket)
      const bag = await chrome.storage.session.get(key)
      const stored = bag[key] as PasskeyBridgeStoredPayload | undefined
      if (!stored) {
        setLoadError('This passkey session expired. Close the window and try again.')
        return
      }
      await chrome.storage.session.remove(key)
      setPayload(stored)
    })()
  }, [])

  const runCeremony = useCallback(() => {
    if (!payload || !ticket || busy) return
    setBusy(true)

    void (async () => {
      try {
        let response: unknown
        if (payload.mode === 'registration') {
          response = await startRegistration({
            optionsJSON: prepareRegistrationOptionsForCreate(payload.optionsJSON),
          } as Parameters<typeof startRegistration>[0])
        } else {
          response = await startAuthentication({
            optionsJSON: prepareAuthenticationOptionsForGet(payload.optionsJSON),
          } as Parameters<typeof startAuthentication>[0])
        }
        await publishPasskeyBridgeResult({ ticket, ok: true, response })
        window.close()
      } catch (e) {
        const msg = formatWebauthnBrowserError(e)
        await publishPasskeyBridgeResult({ ticket, ok: false, error: msg })
        window.close()
      }
    })()
  }, [busy, payload, ticket])

  const registering = payload?.mode === 'registration'
  const walletName = payload?.accountLabel?.trim()
  const ready = Boolean(payload && ticket)

  const title = registering ? 'Create Passkey' : 'Unlock with Passkey'
  const subtitle = registering
    ? 'Save a passkey for your Latch wallet'
    : walletName
      ? `Confirm it's you to continue with ${walletName}`
      : "Confirm it's you to continue in Latch"
  const cardTitle = registering ? 'New Passkey' : (walletName ?? 'Latch Passkey')

  const buttonLabel = loadError
    ? 'Close'
    : busy
      ? 'Waiting for passkey…'
      : ready
        ? 'Continue'
        : 'Preparing…'

  return (
    <div className="h-screen w-full bg-[#020202]">
      <PasskeyStepLayout
        surface="popup"
        title={title}
        subtitle={subtitle}
        cardTitle={cardTitle}
        showCard={ready}
        statusMessage={busy ? 'Complete the passkey prompt from your system…' : null}
        errorMessage={loadError}
        buttonLabel={buttonLabel}
        buttonDisabled={loadError ? false : !ready || busy}
        onSubmit={loadError ? () => window.close() : runCeremony}
      />
    </div>
  )
}
