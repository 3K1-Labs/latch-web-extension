import { BackendError } from '../api/client'

/**
 * A build answered 409 `rules_changed`: the wallet's rules changed while it was simulating and
 * the server re-indexed the account before answering. Build once more; a second
 * `rules_changed` is surfaced to the caller.
 */
export async function buildRetryingOnceOnRulesChanged<T>(build: () => Promise<T>): Promise<T> {
  try {
    return await build()
  } catch (e) {
    if (e instanceof BackendError && e.status === 409 && e.code === 'rules_changed') {
      return await build()
    }
    throw e
  }
}
