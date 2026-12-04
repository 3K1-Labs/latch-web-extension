import React, { type ClipboardEvent } from 'react'
import { Trash2 } from 'lucide-react'

import type { MultisigAccount, MultisigPendingInvite } from '@latch/types'

import chevronUrl from 'url:../../../../assets/menu/icon-chevron-down.svg'
import { parseInviteTokenFromInput } from '../../lib/cosignDeepLink'
import { truncateMiddle } from '../../lib/sendAddress'
import { OnboardingPillButton } from '../../onboarding/components/OnboardingPillButton'
import { SETTINGS_FIELD_CLASS, SETTINGS_FIELD_INPUT_CLASS } from '../settings/SettingsFormField'
import { FlowPage } from '../../components/page/FlowPage'
import {
  FLOW_CARD_CLASS,
  FlowEmptyCard,
  FlowError,
  FlowSection,
} from '../../components/page/flowUi'

export function MultisigWalletsScreen({
  deployed,
  pendingInvites,
  joinCode,
  joinCodeError,
  onBack,
  onOpenDeployed,
  onOpenPendingInvite,
  onJoinCodeChange,
  onSubmitJoinCode,
  onRemovePendingInvite,
}: {
  deployed: MultisigAccount[]
  pendingInvites: MultisigPendingInvite[]
  joinCode: string
  joinCodeError: string | null
  onBack: () => void
  onOpenDeployed: (account: MultisigAccount) => void
  onOpenPendingInvite: (invite: MultisigPendingInvite) => void
  onJoinCodeChange: (code: string) => void
  onSubmitJoinCode: () => void
  onRemovePendingInvite: (token: string) => void
}) {
  return (
    <FlowPage title="Multisig Wallets" onBack={onBack}>
      <FlowSection label="Your wallets">
        {deployed.length === 0 ? (
          <FlowEmptyCard>No deployed multisig wallets yet.</FlowEmptyCard>
        ) : (
          deployed.map((account) => (
            <button
              key={account.smartAccountAddress}
              type="button"
              onClick={() => onOpenDeployed(account)}
              className={`${FLOW_CARD_CLASS} flex items-center gap-3 px-5 py-[14px] text-left`}
            >
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="truncate text-[18px] font-medium leading-[26px] text-white">
                  {account.label ?? 'Multisig wallet'}
                </span>
                <span className="truncate text-[14px] font-normal leading-[22px] text-[#706f6f]">
                  {truncateMiddle(account.smartAccountAddress, 4, 4)}
                  {account.threshold != null ? ` · Threshold ${account.threshold}` : ''}
                </span>
              </span>
              <img
                src={chevronUrl}
                alt=""
                className="block size-5 shrink-0 -rotate-90"
                aria-hidden
              />
            </button>
          ))
        )}
      </FlowSection>

      <FlowSection label="Pending invites">
        {pendingInvites.length === 0 ? (
          <FlowEmptyCard>No pending invites.</FlowEmptyCard>
        ) : (
          pendingInvites.map((invite) => {
            const name = invite.walletName ?? 'Multisig invite'
            return (
              <div
                key={invite.token}
                className={`${FLOW_CARD_CLASS} flex items-center gap-3 px-5 py-[14px]`}
              >
                <button
                  type="button"
                  className="flex min-w-0 flex-1 flex-col gap-1 text-left"
                  onClick={() => onOpenPendingInvite(invite)}
                >
                  <span className="w-full truncate text-[18px] font-medium leading-[26px] text-white">
                    {name}
                  </span>
                  <span className="text-[14px] font-normal leading-[22px] text-[#ffbb2c]">
                    Waiting for deploy
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={`Remove ${name}`}
                  className="inline-flex size-6 shrink-0 items-center justify-center text-[#706f6f] transition-colors hover:text-[#ea471e]"
                  onClick={() => onRemovePendingInvite(invite.token)}
                >
                  <Trash2 className="size-4" strokeWidth={1.5} aria-hidden />
                </button>
              </div>
            )
          })
        )}
      </FlowSection>

      <FlowSection label="Join with code">
        <div className={SETTINGS_FIELD_CLASS}>
          <input
            value={joinCode}
            aria-label="Invite link or code"
            onChange={(e) => onJoinCodeChange(e.target.value)}
            onPaste={(e: ClipboardEvent<HTMLInputElement>) => {
              const text = e.clipboardData.getData('text/plain')
              const token = parseInviteTokenFromInput(text)
              if (!token) return
              e.preventDefault()
              onJoinCodeChange(token)
            }}
            placeholder="Paste invite link or code"
            autoComplete="off"
            spellCheck={false}
            className={SETTINGS_FIELD_INPUT_CLASS}
          />
        </div>
        {joinCodeError ? <FlowError>{joinCodeError}</FlowError> : null}
        <OnboardingPillButton
          className="mt-1 shrink-0"
          disabled={!joinCode.trim()}
          onClick={onSubmitJoinCode}
        >
          Open Invite
        </OnboardingPillButton>
      </FlowSection>
    </FlowPage>
  )
}
