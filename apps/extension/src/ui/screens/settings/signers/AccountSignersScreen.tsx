import type { AccountSignerRecord } from '@latch/types'

import plusIconUrl from 'url:../../../../../assets/accounts/icon-plus.svg'

import { LoadingScreen } from '../../../components/LoadingScreen'
import { FlowPage } from '../../../components/page/FlowPage'
import {
  FLOW_CARD_CLASS,
  FlowEmptyCard,
  FlowError,
  FlowHint,
  FlowSection,
  SecondaryPillButton,
} from '../../../components/page/flowUi'
import { OnboardingPillButton } from '../../../onboarding/components/OnboardingPillButton'
import { AccountSignerRow } from './AccountSignerRow'

/** Passkeys that can sign for the active wallet. No Figma frame; follows the redesigned pages. */
export function AccountSignersScreen({
  signers,
  loading,
  busyLabel,
  error,
  onReverify,
  onBack,
  onAddBackupPasskey,
  onFinishSetup,
  onRemoveSigner,
}: {
  signers: AccountSignerRecord[]
  loading: boolean
  busyLabel: string | null
  error: string | null
  onReverify?: () => void
  onBack: () => void
  onAddBackupPasskey: () => void
  onFinishSetup: (credentialId: string) => void
  onRemoveSigner: (credentialId: string) => void
}) {
  const busy = Boolean(busyLabel)

  return (
    <>
      <FlowPage
        title="Signers"
        intro="Any passkey listed here can approve transactions for this wallet on its own, and can restore it on a new device."
        onBack={onBack}
        rightAction={
          <button
            type="button"
            onClick={onAddBackupPasskey}
            disabled={busy}
            aria-label="Add a signer"
            className="relative size-10 shrink-0 overflow-clip rounded-[40px] border-2 border-solid border-[#76b101] bg-[#76b101] shadow-[-1px_8px_12px_0px_rgba(177,177,177,0.12)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <img
              src={plusIconUrl}
              alt=""
              width={20}
              height={20}
              className="absolute left-1/2 top-1/2 block size-5 -translate-x-1/2 -translate-y-1/2"
              aria-hidden
            />
          </button>
        }
        footer={
          <OnboardingPillButton disabled={busy} onClick={onAddBackupPasskey}>
            Add Backup Passkey
          </OnboardingPillButton>
        }
      >
        {error ? (
          <div className={`${FLOW_CARD_CLASS} flex flex-col gap-3 p-4`}>
            <FlowError>{error}</FlowError>
            {onReverify ? (
              <SecondaryPillButton
                onClick={onReverify}
                disabled={busy}
                className="!h-10 !text-[14px]"
              >
                Verify with your current passkey
              </SecondaryPillButton>
            ) : null}
          </div>
        ) : null}

        <FlowSection label="Passkeys">
          {signers.length > 0 ? (
            signers.map((signer) => (
              <AccountSignerRow
                key={signer.credentialId}
                signer={signer}
                busy={busy}
                onFinishSetup={
                  signer.status === 'pending' ? () => onFinishSetup(signer.credentialId) : undefined
                }
                onRemove={
                  signer.role === 'backup' ? () => onRemoveSigner(signer.credentialId) : undefined
                }
              />
            ))
          ) : (
            <FlowEmptyCard>
              {loading
                ? 'Loading signers…'
                : 'No passkeys are recorded for this wallet on this device.'}
            </FlowEmptyCard>
          )}
        </FlowSection>

        <FlowHint>
          This list shows the passkeys added on this device. Backup passkeys added elsewhere still
          work, but will not appear here.
        </FlowHint>
      </FlowPage>

      {busyLabel ? (
        <LoadingScreen
          label={busyLabel}
          description="Approve the request with your passkey when prompted. Keep this window open."
        />
      ) : null}
    </>
  )
}
