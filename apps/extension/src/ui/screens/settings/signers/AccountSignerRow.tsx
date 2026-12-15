import { Fingerprint, Trash2 } from 'lucide-react'

import type { AccountSignerRecord } from '@latch/types'

import { FLOW_CARD_CLASS, FlowIconDisc } from '../../../components/page/flowUi'

/** Credential ids are long base64url strings; show just enough to tell two apart. */
function truncateCredentialId(credentialId: string): string {
  if (credentialId.length <= 14) return credentialId
  return `${credentialId.slice(0, 4)}…${credentialId.slice(-4)}`
}

function badgeFor(signer: AccountSignerRecord): { label: string; className: string } {
  if (signer.status === 'pending') {
    return { label: 'Setup incomplete', className: 'bg-[rgba(255,173,0,0.12)] text-[#ffad00]' }
  }
  if (signer.role === 'primary') {
    return { label: 'This device', className: 'bg-[rgba(118,177,1,0.16)] text-[#8bb101]' }
  }
  return { label: 'Backup', className: 'bg-[rgba(241,246,225,0.08)] text-[#a09f9f]' }
}

export function AccountSignerRow({
  signer,
  busy,
  onFinishSetup,
  onRemove,
}: {
  signer: AccountSignerRecord
  busy?: boolean
  onFinishSetup?: () => void
  onRemove?: () => void
}) {
  const badge = badgeFor(signer)
  const label = signer.label?.trim() || (signer.role === 'primary' ? 'Wallet passkey' : 'Passkey')

  return (
    <div className={`${FLOW_CARD_CLASS} flex flex-col gap-3 px-4 py-[14px]`}>
      <div className="flex w-full items-center gap-3">
        <FlowIconDisc icon={Fingerprint} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="truncate text-[16px] font-medium leading-6 text-white" title={label}>
            {label}
          </span>
          <div className="flex min-w-0 items-center gap-2">
            <span className="min-w-0 truncate font-mono text-[12px] leading-5 text-[#706f6f]">
              {truncateCredentialId(signer.credentialId)}
            </span>
            <span
              className={[
                'shrink-0 whitespace-nowrap rounded-full px-2 text-[12px] font-medium leading-5',
                badge.className,
              ].join(' ')}
            >
              {badge.label}
            </span>
          </div>
        </div>
        {onRemove ? (
          <button
            type="button"
            onClick={onRemove}
            disabled={busy}
            aria-label={`Remove ${label}`}
            className="inline-flex size-6 shrink-0 items-center justify-center text-[#706f6f] transition-colors hover:text-[#ea471e] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Trash2 className="size-4" strokeWidth={1.5} aria-hidden />
          </button>
        ) : null}
      </div>

      {onFinishSetup ? (
        <button
          type="button"
          onClick={onFinishSetup}
          disabled={busy}
          className="flex h-10 w-full items-center justify-center rounded-[100px] bg-[#1a1a1a] text-[14px] font-medium leading-[22px] text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          Finish setup
        </button>
      ) : null}
    </div>
  )
}
