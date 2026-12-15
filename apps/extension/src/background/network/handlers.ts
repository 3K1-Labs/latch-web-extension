import type { BackgroundMessage } from '@latch/types'

import type { OkFn } from '../messageResponse'
import { applyDeveloperMode } from '../api/developerMode'
import { previewLatchApiBaseUrl } from '../api/config'
import { getDeveloperApiTarget, getDeveloperMode } from '../storage'
import { getNetworkConfig } from './config'

/** Host of the feature-preview latch-api, or null when the build has none. */
function previewHost(): string | null {
  const url = previewLatchApiBaseUrl()
  if (!url) return null
  try {
    return new URL(url).host
  } catch {
    return null
  }
}

/** Returns true if the message type was handled. */
export async function tryHandleNetworkMessage(
  message: BackgroundMessage,
  sendResponse: (response: unknown) => void,
  ok: OkFn
): Promise<boolean> {
  switch (message.type) {
    case 'PING_EXTENSION': {
      sendResponse(ok({ connected: true as const }))
      return true
    }

    case 'GET_ACTIVE_NETWORK': {
      const cfg = await getNetworkConfig()
      sendResponse(ok({ network: cfg.network, networkLabel: cfg.networkLabel }))
      return true
    }

    case 'GET_DEVELOPER_MODE': {
      sendResponse(
        ok({
          enabled: await getDeveloperMode(),
          target: await getDeveloperApiTarget(),
          previewApiHost: previewHost(),
        })
      )
      return true
    }

    case 'SET_DEVELOPER_MODE': {
      const req = message.payload as { enabled: boolean; target?: 'staging' | 'preview' }
      await applyDeveloperMode(
        req.enabled === true,
        req.target === 'preview' ? 'preview' : 'staging'
      )
      sendResponse(ok({ enabled: req.enabled === true }))
      return true
    }

    default:
      return false
  }
}
