import { useCallback, useEffect, useState } from 'react'

import {
  ACCOUNT_CUSTOMIZATION_STORAGE_KEY,
  customizationFromStorageValue,
  DEFAULT_WALLET_CARD_COLOR,
  loadAccountCustomization,
  saveAccountCustomization,
  type AccountCustomization,
} from '../lib/accountCustomization'

/** Card color + avatar for one account; stays in sync across screens via storage events. */
export function useAccountCustomization(accountKey: string | undefined) {
  const [customization, setCustomization] = useState<AccountCustomization>({
    color: DEFAULT_WALLET_CARD_COLOR,
  })

  useEffect(() => {
    if (!accountKey) return
    let cancelled = false
    void loadAccountCustomization(accountKey)
      .then((c) => {
        if (!cancelled) setCustomization(c)
      })
      .catch(() => {})

    const onChanged = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area !== 'local' || !(ACCOUNT_CUSTOMIZATION_STORAGE_KEY in changes)) return
      setCustomization(
        customizationFromStorageValue(
          changes[ACCOUNT_CUSTOMIZATION_STORAGE_KEY].newValue,
          accountKey
        )
      )
    }
    const events = typeof chrome !== 'undefined' ? chrome.storage?.onChanged : undefined
    events?.addListener(onChanged)
    return () => {
      cancelled = true
      events?.removeListener(onChanged)
    }
  }, [accountKey])

  const update = useCallback(
    (patch: Partial<AccountCustomization>) => {
      setCustomization((prev) => ({ ...prev, ...patch }))
      if (!accountKey) return
      void saveAccountCustomization(accountKey, patch).catch(() => {})
    },
    [accountKey]
  )

  return { customization, update }
}
