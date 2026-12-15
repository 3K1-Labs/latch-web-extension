/**
 * Page-context provider — sets `window.latch` via a <script> tag injected by provider-bridge.
 * Must not use chrome.* APIs; talks to the isolated bridge via postMessage only.
 */

import type {
  DappSessionGrant,
  Network,
  OpenSignRequestParams,
  RequestSessionParams,
  RequestSessionResponse,
  Sep0043GetAddressResponse,
  Sep0043GetNetworkResponse,
  Sep0043SignTransactionOptions,
  Sep0043SignTransactionResponse,
  SignTransactionRequest,
  SignTransactionResponse,
} from '@latch/types'

import {
  buildSep0043NetworkResponse,
  buildSepSignRequest,
  mapNativeSignResponseToSep,
  passphraseToNetwork,
  toSep0043Error,
} from './sep0043'

const LATCH_PROVIDER_REQUEST = 'LATCH_PROVIDER_REQUEST'
const LATCH_PROVIDER_RESPONSE = 'LATCH_PROVIDER_RESPONSE'
const LATCH_PROVIDER_EVENT = 'LATCH_PROVIDER_EVENT'
export const LATCH_PROVIDER_MARK = '__latchPostMessageBridge_v1'

class LatchProviderError extends Error {
  code?: string
  constructor(message: string, code?: string) {
    super(message)
    this.name = 'LatchProviderError'
    this.code = code
  }
}

type BridgeResponse<T> = {
  source: typeof LATCH_PROVIDER_RESPONSE
  messageId: number
  ok: boolean
  data?: T
  error?: { message: string; code?: string }
}

type ProviderEventName = 'accountChanged' | 'networkChanged'

type ProviderEventPayload = {
  publicKey: string
  network: Network
}

type ProviderEventMessage = {
  source: typeof LATCH_PROVIDER_EVENT
  event: ProviderEventName
  data: ProviderEventPayload
}

type ProviderEventHandler = (payload: ProviderEventPayload) => void

type SendToBackgroundOptions = {
  timeoutMs?: number
  signal?: AbortSignal
}

export async function sendToBackground<TData>(
  method: string,
  payload: unknown,
  options: SendToBackgroundOptions = {}
): Promise<TData> {
  const timeoutMs = options.timeoutMs ?? 120_000
  const signal = options.signal
  const messageId = Date.now() + Math.random()

  if (signal?.aborted) {
    throw new LatchProviderError('Latch request cancelled', 'cancelled')
  }

  return new Promise((resolve, reject) => {
    let settled = false

    const finish = (
      result: { ok: true; data: TData } | { ok: false; error: LatchProviderError }
    ) => {
      if (settled) return
      settled = true
      window.clearTimeout(timeout)
      window.removeEventListener('message', onMessage)
      if (signal) signal.removeEventListener('abort', onAbort)
      if (result.ok) {
        resolve(result.data)
        return
      }
      reject(result.error)
    }

    const timeout = window.setTimeout(() => {
      finish({
        ok: false,
        error: new LatchProviderError('Latch extension timeout', 'timeout'),
      })
    }, timeoutMs)

    function onAbort() {
      finish({
        ok: false,
        error: new LatchProviderError('Latch request cancelled', 'cancelled'),
      })
    }

    function onMessage(event: MessageEvent) {
      if (event.source !== window) return
      const data = event.data as BridgeResponse<TData>
      if (!data || data.source !== LATCH_PROVIDER_RESPONSE) return
      if (data.messageId !== messageId) return

      if (data.ok) {
        finish({ ok: true, data: data.data as TData })
        return
      }
      finish({
        ok: false,
        error: new LatchProviderError(
          data.error?.message ?? 'Latch request failed',
          data.error?.code
        ),
      })
    }

    window.addEventListener('message', onMessage, false)
    if (signal) signal.addEventListener('abort', onAbort, { once: true })
    window.postMessage(
      {
        source: LATCH_PROVIDER_REQUEST,
        messageId,
        method,
        payload,
      },
      window.location.origin
    )
  })
}

async function fetchActivePublicKey(): Promise<string> {
  const data = await sendToBackground<{ publicKey: string }>('getPublicKey', {
    origin: window.location.origin,
  })
  return data.publicKey
}

async function fetchActiveNetwork(): Promise<Network> {
  const data = await sendToBackground<{ network: Network }>('getNetwork', {})
  return data.network
}

interface LatchProvider {
  isConnected(): Promise<boolean>
  getPublicKey(): Promise<string>
  getNetwork(): Promise<Network>
  signTransaction(request: SignTransactionRequest): Promise<SignTransactionResponse>
  signTransaction(
    xdr: string,
    opts?: Sep0043SignTransactionOptions
  ): Promise<Sep0043SignTransactionResponse>
  getAddress(): Promise<Sep0043GetAddressResponse>
  getNetworkDetails(): Promise<Sep0043GetNetworkResponse>
  openSignRequest(params: OpenSignRequestParams): Promise<void>
  /**
   * Ask the user to let this site's own ed25519 key call `allowedFns` on `targetContract` until
   * the session expires. The site keeps the private key, signs with `context_rule_ids = [ruleId]`
   * and submits and pays fees itself.
   */
  requestSession(params: RequestSessionParams): Promise<RequestSessionResponse>
  /** Sessions this site was granted on the active network. */
  getSessions(): Promise<DappSessionGrant[]>
  disconnect(): Promise<void>
  on(event: ProviderEventName, handler: ProviderEventHandler): void
  off(event: ProviderEventName, handler: ProviderEventHandler): void
  [LATCH_PROVIDER_MARK]?: true
}

function installLatch() {
  const w = window as Window & { latch?: LatchProvider }
  if (w.latch?.[LATCH_PROVIDER_MARK]) return

  const emitter = new EventTarget()
  const handlerMap = new WeakMap<ProviderEventHandler, EventListener>()

  window.addEventListener('message', (event: MessageEvent) => {
    if (event.source !== window) return
    const data = event.data as ProviderEventMessage
    if (!data || data.source !== LATCH_PROVIDER_EVENT) return
    if (data.event !== 'accountChanged' && data.event !== 'networkChanged') return
    if (!data.data?.publicKey) return
    emitter.dispatchEvent(
      new CustomEvent(data.event, {
        detail: {
          publicKey: data.data.publicKey,
          network: data.data.network,
        } satisfies ProviderEventPayload,
      })
    )
  })

  const latch: LatchProvider = {
    [LATCH_PROVIDER_MARK]: true,
    async isConnected() {
      try {
        await sendToBackground('ping', {}, { timeoutMs: 2_000 })
        return true
      } catch {
        return false
      }
    },
    async getPublicKey() {
      return await fetchActivePublicKey()
    },
    async signTransaction(
      requestOrXdr: SignTransactionRequest | string,
      opts?: Sep0043SignTransactionOptions
    ): Promise<SignTransactionResponse | Sep0043SignTransactionResponse> {
      if (typeof requestOrXdr === 'string') {
        try {
          const networkFromPassphrase = passphraseToNetwork(opts?.networkPassphrase)
          const network = networkFromPassphrase ?? (await fetchActiveNetwork())
          const activeAddress = await fetchActivePublicKey()
          const nativeRequest = buildSepSignRequest({
            xdr: requestOrXdr,
            opts,
            activeAddress,
            network,
          })

          const data = await sendToBackground<{ response: SignTransactionResponse }>(
            'signTransaction',
            {
              origin: window.location.origin,
              request: nativeRequest,
            }
          )

          return mapNativeSignResponseToSep(data.response, nativeRequest.accountToSign)
        } catch (err) {
          throw toSep0043Error(err)
        }
      }

      const data = await sendToBackground<{ response: SignTransactionResponse }>(
        'signTransaction',
        {
          origin: window.location.origin,
          request: requestOrXdr,
        }
      )
      return data.response
    },
    async getNetwork() {
      return await fetchActiveNetwork()
    },
    async getAddress() {
      try {
        const address = await fetchActivePublicKey()
        return { address }
      } catch (err) {
        throw toSep0043Error(err)
      }
    },
    async getNetworkDetails() {
      try {
        const network = await fetchActiveNetwork()
        return buildSep0043NetworkResponse(network)
      } catch (err) {
        throw toSep0043Error(err)
      }
    },
    async openSignRequest(params: OpenSignRequestParams) {
      await sendToBackground('openSignRequest', {
        origin: window.location.origin,
        request: {
          network: params.network,
          smartAccountAddress: params.account,
          unsignedTxXdr: params.xdr,
          payloadRef: params.payloadRef,
          callback: params.callback,
          requestId: params.requestId,
          submit: params.submit,
          origin: params.origin ?? window.location.origin,
        },
      })
    },
    async requestSession(params: RequestSessionParams) {
      const data = await sendToBackground<{ session: RequestSessionResponse }>(
        'requestSession',
        {
          origin: window.location.origin,
          request: {
            targetContract: params?.targetContract,
            sessionPublicKey: params?.sessionPublicKey,
            allowedFns: params?.allowedFns,
            durationSeconds: params?.durationSeconds,
          },
        },
        // Review + passkey + submit + confirm: allow up to ~5 minutes.
        { timeoutMs: 300_000 }
      )
      return data.session
    },
    async getSessions() {
      const data = await sendToBackground<{ sessions: DappSessionGrant[] }>('getSessions', {
        origin: window.location.origin,
      })
      return data.sessions
    },
    async disconnect() {
      // Revokes this origin's allowlist entry only. Latch emits no event; the
      // dapp clears its own session once this resolves.
      await sendToBackground('disconnect', {
        origin: window.location.origin,
      })
    },
    on(event, handler) {
      const listener: EventListener = (ev) => {
        const detail = (ev as CustomEvent<ProviderEventPayload>).detail
        handler(detail)
      }
      handlerMap.set(handler, listener)
      emitter.addEventListener(event, listener)
    },
    off(event, handler) {
      const listener = handlerMap.get(handler)
      if (!listener) return
      emitter.removeEventListener(event, listener)
      handlerMap.delete(handler)
    },
  }

  w.latch = latch
}

installLatch()
