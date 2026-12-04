import React from 'react'
import { Check, Copy, QrCode, Share2, type LucideIcon } from 'lucide-react'

import { useCopiedFlag } from '../../components/CopyIconButton'
import { ResultLayout, ResultPrimaryButton } from '../../components/ResultLayout'
import { SuccessMascot } from '../../components/ResultMascots'
import { truncateMiddle } from '../../lib/sendAddress'
import { FLOW_CARD_CLASS, FlowIconDisc } from '../../components/page/flowUi'

export function MultisigDeploySuccessScreen({
  smartAccountAddress,
  onCopyAddress,
  onShareAddress,
  onOpenReceiveQr,
  onGoToWallet,
}: {
  smartAccountAddress: string
  onCopyAddress: () => void | Promise<void>
  onShareAddress: () => void
  onOpenReceiveQr: () => void
  onGoToWallet: () => void
}) {
  const { copied, markCopied } = useCopiedFlag()
  const address = smartAccountAddress.trim()

  return (
    <ResultLayout
      mascot={<SuccessMascot />}
      title="Multisig Wallet Created!"
      textGapClass="gap-[2.469px]"
      message={
        <p className="w-[303px] max-w-full text-[18px] font-medium leading-[26px] text-[#706f6f]">
          Your Multisig wallet is ready to receive funds.
        </p>
      }
      onBack={onGoToWallet}
      onClose={onGoToWallet}
      footerPaddingClass="pb-2 pt-4"
      footer={
        <div className="flex w-full flex-col gap-[15px]">
          <div className={`${FLOW_CARD_CLASS} flex items-center gap-3 px-5 py-3`}>
            <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
              <p className="whitespace-nowrap text-[12px] font-normal leading-5 text-[#706f6f]">
                Wallet Address
              </p>
              <p
                className="whitespace-nowrap text-[14px] font-medium leading-[22px] text-white"
                title={address}
              >
                {address ? truncateMiddle(address, 4, 4) : '—'}
              </p>
            </div>
            <IconAction
              icon={copied ? Check : Copy}
              ariaLabel={copied ? 'Copied' : 'Copy address'}
              onClick={() => {
                if (!address) return
                void Promise.resolve(onCopyAddress())
                  .then(() => markCopied())
                  .catch(() => {})
              }}
            />
            <IconAction icon={Share2} ariaLabel="Share address" onClick={onShareAddress} />
            <IconAction icon={QrCode} ariaLabel="Show QR code" onClick={onOpenReceiveQr} />
          </div>
          <ResultPrimaryButton label="Go to Wallet" onClick={onGoToWallet} />
        </div>
      }
    />
  )
}

function IconAction({
  icon,
  ariaLabel,
  onClick,
}: {
  icon: LucideIcon
  ariaLabel: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onClick={onClick}
      className="shrink-0 rounded-full"
    >
      <FlowIconDisc icon={icon} />
    </button>
  )
}
