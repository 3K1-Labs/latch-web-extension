import type { Network } from '@latch/types'

import { ResultLayout, ResultPrimaryButton } from '../../../components/ResultLayout'
import { SuccessMascot } from '../../../components/ResultMascots'
import { SendViewTransactionLink } from '../../send/SendViewTransactionLink'

/** The deployment that created the account, when the API reports its hash. */
export type CreatedAccountTx = { hash: string; network: Network }

/** Account Created! (Figma 932:29217). "View Transaction" needs a deployment hash to link to. */
export function AddAccountSuccessScreen({
  surface,
  accountName,
  tx,
  onBack,
  onBackToHome,
}: {
  surface: 'popup' | 'sidepanel'
  accountName: string
  tx: CreatedAccountTx | null
  onBack: () => void
  onBackToHome: () => void
}) {
  return (
    <div
      className={[
        'flex h-full w-full min-h-0 flex-col bg-[#020202] px-6 pb-6',
        surface === 'sidepanel' ? 'pt-8' : 'pt-7',
      ].join(' ')}
    >
      <ResultLayout
        mascot={<SuccessMascot />}
        title="Account Created!"
        textGapClass="gap-[2.469px]"
        message={
          <p className="w-[303px] max-w-full break-words text-[18px] font-medium leading-[26px] text-[#706f6f]">
            {accountName} has been successfully set up and is now your active account.
          </p>
        }
        onBack={onBack}
        onClose={onBackToHome}
        footerPaddingClass="pb-2 pt-4"
        footer={
          <div className="flex w-full flex-col gap-[15px]">
            <ResultPrimaryButton label="Back to Home" onClick={onBackToHome} />
            {tx ? <SendViewTransactionLink hash={tx.hash} network={tx.network} /> : null}
          </div>
        }
      />
    </div>
  )
}
