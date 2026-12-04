import React from 'react'
import { QRCodeSVG } from 'qrcode.react'

import { FLOW_CARD_CLASS, FlowCopyButton } from '../../components/page/flowUi'

/** Invite QR on a white panel (Receive card, Figma 1104:21481) with link / code copy pills. */
export function MultisigInviteShareCard({
  inviteUrl,
  inviteToken,
}: {
  inviteUrl: string
  inviteToken: string
}) {
  return (
    <div className={`${FLOW_CARD_CLASS} flex flex-col gap-4 p-5`}>
      <p className="text-[14px] font-normal leading-[22px] text-[#706f6f]">
        Share the link or invite code so co-owners can join this wallet.
      </p>
      <div className="self-center rounded-[13px] bg-white p-3">
        <QRCodeSVG value={inviteUrl} size={132} bgColor="#FFFFFF" fgColor="#000000" />
      </div>
      <p className="break-all text-center text-[12px] font-normal leading-5 text-[#706f6f]">
        {inviteToken}
      </p>
      <div className="flex w-full gap-3">
        <FlowCopyButton text={inviteUrl} label="Copy Link" />
        <FlowCopyButton text={inviteToken} label="Copy Code" />
      </div>
    </div>
  )
}
