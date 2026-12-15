import React from 'react'
import { QRCodeSVG } from 'qrcode.react'

import stellarLogoUrl from 'url:../../../../../assets/send/token-stellar-summary.png'
import walletLinkIconUrl from 'url:../../../../../assets/receive/icon-wallet-link.svg'

import { truncateMiddle } from '../../../lib/sendAddress'

/** Figma 1104:21481 — QR panel is 223.81×229.988 inside a 253×320 card. */
const QR_PANEL_WIDTH = 224
const QR_PANEL_HEIGHT = 230
const QR_SIZE = 188
/** Centre badge covers ~7% of the code; level "H" error correction absorbs it. */
const BADGE_SIZE = 48

export function ReceiveQrCard({ address }: { address: string }) {
  return (
    <div className="relative h-[320px] w-[253px] shrink-0 overflow-clip rounded-[28px] border border-solid border-[#1a1a1a] bg-[#0f0f0f]">
      <div
        className="absolute left-1/2 top-[14px] flex -translate-x-1/2 items-center justify-center rounded-[13px] bg-white"
        style={{ width: QR_PANEL_WIDTH, height: QR_PANEL_HEIGHT }}
      >
        {address ? (
          <QRCodeSVG
            value={address}
            size={QR_SIZE}
            level="H"
            includeMargin={false}
            bgColor="#FFFFFF"
            fgColor="#000000"
          />
        ) : null}
        <div
          className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[12px] border-[1.5px] border-solid border-[#2b2b2b] bg-white"
          style={{ width: BADGE_SIZE, height: BADGE_SIZE }}
        >
          <img src={stellarLogoUrl} alt="" className="size-[28px] object-cover" aria-hidden />
        </div>
      </div>

      <div className="absolute left-[17px] right-[17px] top-[257px] flex items-end justify-between">
        <div className="flex w-[137px] flex-col items-start gap-[2px]">
          <p className="w-full text-[12px] font-normal leading-[20px] text-[#706f6f]">
            Stellar Wallet
          </p>
          <p className="whitespace-nowrap text-[14px] font-medium leading-[22px] text-white">
            {address ? truncateMiddle(address, 6, 6) : '—'}
          </p>
        </div>
        <img
          src={walletLinkIconUrl}
          alt=""
          width={31}
          height={16.58}
          className="block h-[16.58px] w-[31px] shrink-0"
          aria-hidden
        />
      </div>
    </div>
  )
}
