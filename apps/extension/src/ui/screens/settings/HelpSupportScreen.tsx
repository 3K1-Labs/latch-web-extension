import React from 'react'
import { Check } from 'lucide-react'

import chatIconUrl from 'url:../../../../assets/settings/icon-chat.svg'
import copyIconUrl from 'url:../../../../assets/settings/icon-copy-small.svg'
import emailIconUrl from 'url:../../../../assets/settings/icon-email.svg'
import { useCopiedFlag } from '../../components/CopyIconButton'
import { SettingsOptionRow } from './SettingsOptionRow'
import { SettingsPageHeader } from './SettingsPageHeader'

export const SUPPORT_EMAIL = 'support@latch.com'

function CopyEmailButton() {
  const { copied, markCopied } = useCopiedFlag()
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard
          .writeText(SUPPORT_EMAIL)
          .then(markCopied)
          .catch(() => {})
      }}
      className="relative size-3 shrink-0 overflow-clip"
      aria-label={copied ? 'Email copied' : 'Copy support email'}
    >
      {copied ? (
        <Check className="size-3 text-[#8BB101]" strokeWidth={2.5} aria-hidden />
      ) : (
        <span className="absolute inset-[12.5%]">
          <img
            src={copyIconUrl}
            alt=""
            className="absolute inset-[-6.67%] block size-auto max-w-none"
            aria-hidden
          />
        </span>
      )}
    </button>
  )
}

/** Help & Support (Figma 915:39903). Live chat has no destination yet, so it is display-only. */
export function HelpSupportScreen({
  surface,
  onBack,
}: {
  surface: 'popup' | 'sidepanel'
  onBack: () => void
}) {
  return (
    <div
      className={[
        'flex h-full w-full min-h-0 flex-col overflow-y-auto bg-[#020202] px-6 pb-6',
        surface === 'sidepanel' ? 'pt-8' : 'pt-7',
      ].join(' ')}
    >
      <SettingsPageHeader title="Help & Support" onBack={onBack} />

      <div className="mt-10 flex w-full flex-col items-start gap-[11px]">
        <SettingsOptionRow
          iconUrl={chatIconUrl}
          title="Live Chat support"
          subtitle="Chat with our support team"
        />
        <SettingsOptionRow
          iconUrl={emailIconUrl}
          title="Email support"
          subtitle={
            <>
              <span>{SUPPORT_EMAIL}</span>
              <CopyEmailButton />
            </>
          }
        />
      </div>
    </div>
  )
}
