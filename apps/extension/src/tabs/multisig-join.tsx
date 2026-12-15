import '../style.css'

import { useEffect, useState } from 'react'

import type { GetAccountsResponse, StoredAccount } from '@latch/types'

import { friendlyError, sendToBackground } from '../ui/lib/backgroundClient'
import {
  clearMultisigJoinQueryFromLocation,
  parseMultisigJoinTokenFromLocation,
} from '../ui/lib/multisigDeepLink'
import { MultisigJoinFlow } from '../ui/multisig/MultisigJoinFlow'
import { OnboardingLayout } from '../ui/onboarding/OnboardingLayout'

export default function MultisigJoinTab() {
  const [token] = useState(() => parseMultisigJoinTokenFromLocation())
  const [accounts, setAccounts] = useState<StoredAccount[]>([])
  const [bootError, setBootError] = useState<string | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    clearMultisigJoinQueryFromLocation()
  }, [])

  useEffect(() => {
    void sendToBackground<undefined, GetAccountsResponse>({
      type: 'GET_ACCOUNTS',
      payload: undefined,
    })
      .then((res) => {
        if (!res.ok || !res.data) throw new Error(friendlyError(res.error))
        setAccounts(res.data.accounts)
      })
      .catch((e) => {
        setBootError(e instanceof Error ? e.message : String(e))
      })
      .finally(() => setReady(true))
  }, [])

  if (!token) {
    return (
      <OnboardingLayout>
        <div className="flex w-[420px] max-w-full flex-col items-center gap-2 rounded-[24px] bg-[#020202] px-6 py-10 text-center">
          <h1 className="text-[24px] font-semibold leading-8 text-white">Invalid invite link</h1>
          <p className="text-[18px] font-medium leading-[26px] text-[#706f6f]">
            This link is missing an invite token. Ask the wallet creator to share a new invite.
          </p>
        </div>
      </OnboardingLayout>
    )
  }

  return (
    <OnboardingLayout>
      <div className="flex h-[743px] max-h-[calc(100vh-48px)] w-[420px] max-w-full flex-col overflow-clip rounded-[24px] bg-[#020202] p-6">
        {!ready ? (
          <div className="flex flex-1 items-center justify-center text-[14px] leading-[22px] text-[#706f6f]">
            Loading invite…
          </div>
        ) : bootError ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
            <p className="text-[14px] leading-[22px] text-red-400">{bootError}</p>
          </div>
        ) : (
          <MultisigJoinFlow
            token={token}
            accounts={accounts}
            surface="popup"
            onAccountsSynced={async () => {
              const res = await sendToBackground<undefined, GetAccountsResponse>({
                type: 'GET_ACCOUNTS',
                payload: undefined,
              })
              if (res.ok && res.data) setAccounts(res.data.accounts)
            }}
          />
        )}
      </div>
    </OnboardingLayout>
  )
}
