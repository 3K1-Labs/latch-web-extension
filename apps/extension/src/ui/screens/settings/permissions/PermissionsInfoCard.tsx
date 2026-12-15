import type { ReactNode } from 'react'

import { FLOW_CARD_CLASS } from '../../../components/page/flowUi'

export function PermissionsInfoCard({
  title,
  tone = 'default',
  children,
}: {
  title: string
  tone?: 'default' | 'warning'
  children: ReactNode
}) {
  const warning = tone === 'warning'
  return (
    <div
      className={
        warning
          ? 'w-full shrink-0 rounded-[20px] border border-solid border-[rgba(234,71,30,0.24)] bg-[rgba(234,71,30,0.08)] px-5 py-4'
          : `${FLOW_CARD_CLASS} px-5 py-4`
      }
    >
      <h2
        className={[
          'text-[16px] font-medium leading-6',
          warning ? 'text-[#ea471e]' : 'text-white',
        ].join(' ')}
      >
        {title}
      </h2>
      <div
        className={[
          'mt-1.5 text-[14px] font-normal leading-5 tracking-[0.14px]',
          warning ? 'text-[#a09f9f]' : 'text-[#706f6f]',
        ].join(' ')}
      >
        {children}
      </div>
    </div>
  )
}
