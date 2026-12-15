import { useEffect, useState } from 'react'

import {
  ACCOUNT_CUSTOMIZATION_STORAGE_KEY,
  loadAllAccountCustomizations,
} from '../../../lib/accountCustomization'

/** Custom avatar data URL per account id; follows Customisation edits via storage events. */
export function useAllAccountAvatars(): Record<string, string | undefined> {
  const [avatars, setAvatars] = useState<Record<string, string | undefined>>({})

  useEffect(() => {
    let cancelled = false
    const load = () => {
      void loadAllAccountCustomizations()
        .then((all) => {
          if (cancelled) return
          const next: Record<string, string | undefined> = {}
          for (const [id, c] of Object.entries(all)) next[id] = c.avatarDataUrl
          setAvatars(next)
        })
        .catch(() => {})
    }
    load()

    const onChanged = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === 'local' && ACCOUNT_CUSTOMIZATION_STORAGE_KEY in changes) load()
    }
    const events = typeof chrome !== 'undefined' ? chrome.storage?.onChanged : undefined
    events?.addListener(onChanged)
    return () => {
      cancelled = true
      events?.removeListener(onChanged)
    }
  }, [])

  return avatars
}
