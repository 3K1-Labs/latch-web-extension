import React from 'react'
import { Check } from 'lucide-react'

import stellarIconUrl from 'url:../../../../assets/icons/stellar.svg'
import copyIconUrl from 'url:../../../../assets/transaction-detail/icon-copy.svg'
import dotUrl from 'url:../../../../assets/transaction-detail/dot-6.svg'
import openIconUrl from 'url:../../../../assets/transaction-detail/icon-open.svg'
import { useCopiedFlag } from '../../components/CopyIconButton'
import { truncateMiddle } from '../../lib/sendAddress'

const time = new Intl.DateTimeFormat(undefined, {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
const date = new Intl.DateTimeFormat(undefined, {
  day: '2-digit',
  month: '2-digit',
  year: '2-digit',
})

const LABEL = 'shrink-0 text-[14px] font-normal leading-[24px] tracking-[0.28px] text-[#706f6f]'
const VALUE =
  'min-w-0 truncate text-right text-[14px] font-medium leading-[24px] tracking-[0.28px] text-white'

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex w-full items-center justify-between gap-3 py-2">
      <span className={LABEL}>{label}</span>
      <div className="flex min-w-0 items-center justify-end gap-2">{children}</div>
    </div>
  )
}

/** tabler:copy (Figma 908:17909), drawn inside its 18px frame as in the design. */
function CopyAddressButton({ address, label }: { address: string; label: string }) {
  const { copied, markCopied } = useCopiedFlag()
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard
          .writeText(address)
          .then(markCopied)
          .catch(() => {})
      }}
      className="relative size-[18px] shrink-0 overflow-clip"
      aria-label={copied ? `${label} address copied` : `Copy ${label} address`}
    >
      {copied ? (
        <Check className="size-[18px] text-[#FFC508]" strokeWidth={2} aria-hidden />
      ) : (
        <span className="absolute inset-[12.5%_12.5%_16.67%_12.5%]">
          <img
            src={copyIconUrl}
            alt=""
            className="absolute inset-[-6.27%_-5.93%_-6.28%_-5.93%] block size-auto max-w-none"
            aria-hidden
          />
        </span>
      )}
    </button>
  )
}

function AddressRow({ label, address }: { label: string; address: string }) {
  return (
    <Row label={label}>
      <span className={VALUE} title={address}>
        {truncateMiddle(address, 6, 6)}
      </span>
      <CopyAddressButton address={address} label={label} />
    </Row>
  )
}

/**
 * Details card (Figma 908:17892). Network fee and block number are left out: history
 * rows don't carry them, and the design's sample values would be made up.
 */
export function TransactionDetailCard({
  transactionHash,
  explorerUrl,
  createdAt,
  from,
  to,
  networkLabel,
}: {
  transactionHash: string
  explorerUrl: string
  createdAt: string
  from: string
  to: string
  networkLabel: string
}) {
  const at = new Date(createdAt)
  const hasDate = !Number.isNaN(at.getTime())

  return (
    <div className="flex w-full flex-col items-end gap-2 rounded-[20px] border border-solid border-[#1a1a1a] bg-[#0f0f0f] p-5">
      {transactionHash ? (
        <Row label="Transaction Hash">
          <span className={VALUE} title={transactionHash}>
            {truncateMiddle(transactionHash, 6, 6)}
          </span>
          <a
            href={explorerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="relative size-[18px] shrink-0"
            aria-label="View on Stellar Expert"
          >
            <img src={openIconUrl} alt="" className="block size-[18px]" aria-hidden />
          </a>
        </Row>
      ) : null}
      {hasDate ? (
        <Row label="Date">
          <span className="flex items-center gap-[10px] whitespace-nowrap text-right text-[14px] font-medium leading-[24px] tracking-[0.28px] text-white">
            <span>{time.format(at)}</span>
            <img src={dotUrl} alt="" className="block size-[6px] shrink-0" aria-hidden />
            <span>{date.format(at)}</span>
          </span>
        </Row>
      ) : null}
      {from ? <AddressRow label="From" address={from} /> : null}
      {to ? <AddressRow label="To" address={to} /> : null}
      <div className="flex w-full items-center justify-between gap-3 py-2">
        <span className="shrink-0 text-[16px] font-normal leading-[24px] tracking-[0.32px] text-[#706f6f]">
          Provider
        </span>
        <span className="flex min-w-0 items-center justify-center gap-[10px]">
          <img
            src={stellarIconUrl}
            alt=""
            className="h-5 w-[22px] shrink-0 rounded-[4px] object-contain"
            aria-hidden
          />
          <span className="truncate whitespace-nowrap text-right text-[16px] font-medium leading-[24px] tracking-[0.32px] text-white">
            {networkLabel}
          </span>
        </span>
      </div>
    </div>
  )
}
