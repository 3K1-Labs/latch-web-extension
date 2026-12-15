import React from 'react'

import userAvatarUrl from 'url:../../../../assets/icons/user.png'
import chevronUrl from 'url:../../../../assets/menu/icon-chevron-down.svg'
import dividerUrl from 'url:../../../../assets/menu/divider.svg'
import exploreIconUrl from 'url:../../../../assets/menu/icon-explore.svg'
import historyIconUrl from 'url:../../../../assets/menu/icon-history.svg'
import policyIconUrl from 'url:../../../../assets/menu/icon-policy.svg'
import profileIconUrl from 'url:../../../../assets/menu/icon-profile.svg'
import settingsIconUrl from 'url:../../../../assets/menu/icon-settings.svg'
import supportIconUrl from 'url:../../../../assets/menu/icon-support.svg'
import walletIconUrl from 'url:../../../../assets/menu/icon-wallet.svg'
import { truncateMiddle } from '../../lib/sendAddress'
import { CopyAddressChip } from './CopyAddressChip'

type MenuItem = { label: string; iconUrl: string; onClick?: () => void }

function MenuRow({ item, compact }: { item: MenuItem; compact: boolean }) {
  const content = (
    <>
      <span className="relative size-8 shrink-0 overflow-clip rounded-[100px] bg-[#1a1a1a]">
        <img
          src={item.iconUrl}
          alt=""
          className="absolute left-1/2 top-1/2 block size-5 -translate-x-1/2 -translate-y-1/2"
          aria-hidden
        />
      </span>
      <span className="whitespace-nowrap text-[18px] font-medium leading-[26px] text-white">
        {item.label}
      </span>
    </>
  )
  const className = [
    'flex w-full shrink-0 items-center gap-3 text-left',
    // Figma rows are 64px (py-16); the 600px popup uses 56px so the whole menu fits.
    compact ? 'py-3' : 'py-4',
  ].join(' ')

  // Items with no screen yet (Policies, Help & Support) render as in the design but do nothing.
  if (!item.onClick) {
    return (
      <div className={className} aria-disabled="true">
        {content}
      </div>
    )
  }
  return (
    <button type="button" onClick={item.onClick} className={className}>
      {content}
    </button>
  )
}

/** Profile menu (Figma 914:33781), opened from the home avatar. */
export function ProfileMenu({
  surface,
  accountName,
  accountAddress,
  onOpenAccounts,
  onOpenProfile,
  onOpenExplore,
  onOpenMultisigWallets,
  onOpenHistory,
  onOpenSettings,
  onClose,
}: {
  surface: 'popup' | 'sidepanel'
  accountName: string
  accountAddress: string
  onOpenAccounts: () => void
  onOpenProfile: () => void
  onOpenExplore?: () => void
  onOpenMultisigWallets?: () => void
  onOpenHistory?: () => void
  onOpenSettings: () => void
  onClose: () => void
}) {
  const compact = surface === 'popup'
  const address = accountAddress.trim()
  const hasAddress = address.length > 0 && address !== '—'

  const mainItems: MenuItem[] = [
    { label: 'Profile', iconUrl: profileIconUrl, onClick: onOpenProfile },
    { label: 'Explore', iconUrl: exploreIconUrl, onClick: onOpenExplore },
    { label: 'Multisig Wallets', iconUrl: walletIconUrl, onClick: onOpenMultisigWallets },
    { label: 'Policies', iconUrl: policyIconUrl },
    { label: 'History', iconUrl: historyIconUrl, onClick: onOpenHistory },
  ]
  const footerItems: MenuItem[] = [
    { label: 'Settings', iconUrl: settingsIconUrl, onClick: onOpenSettings },
    { label: 'Help & Support', iconUrl: supportIconUrl },
  ]

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#020202]">
      <nav
        aria-label="Menu"
        className={[
          'absolute bottom-0 left-0 top-0 flex w-[calc(75%-16px)] min-h-0 flex-col overflow-y-auto pb-6 pl-6 pr-[9px]',
          surface === 'sidepanel' ? 'pt-8' : 'pt-7',
        ].join(' ')}
      >
        {/* Account (914:33804): opens the account switcher; the address has its own copy chip. */}
        <div className="flex w-full shrink-0 items-start gap-3 border-b border-solid border-[#1a1a1a] py-[14px]">
          <button
            type="button"
            onClick={onOpenAccounts}
            className="size-11 shrink-0 rounded-[100px] bg-white"
            aria-label="Switch account"
          >
            <img
              src={userAvatarUrl}
              alt=""
              className="block size-full rounded-[100px] object-cover"
              aria-hidden
            />
          </button>
          <div className="flex min-w-0 flex-1 flex-col items-start gap-[6px]">
            <button
              type="button"
              onClick={onOpenAccounts}
              className="flex w-full items-center justify-between gap-3 text-left"
            >
              <span className="min-w-0 truncate text-[24px] font-medium leading-[32px] text-white">
                {accountName}
              </span>
              <img
                src={chevronUrl}
                alt=""
                className="block size-5 shrink-0 -rotate-90"
                aria-hidden
              />
            </button>
            {hasAddress ? (
              <div className="flex items-center gap-2">
                <span className="whitespace-nowrap text-[14px] font-normal leading-[22px] text-[#706f6f]">
                  {truncateMiddle(address, 4, 4)}
                </span>
                <CopyAddressChip address={address} />
              </div>
            ) : null}
          </div>
        </div>

        <div className="mt-[23px] flex w-full shrink-0 flex-col items-start gap-1">
          {mainItems.map((item) => (
            <MenuRow key={item.label} item={item} compact={compact} />
          ))}
        </div>

        {/* Figma: Settings (top 627) sits 115px below the end of the main list (176 + 336). */}
        <div className="mt-[115px] flex w-full shrink-0 flex-col items-start gap-[9px]">
          {footerItems.map((item) => (
            <MenuRow key={item.label} item={item} compact={compact} />
          ))}
        </div>
      </nav>

      <img
        src={dividerUrl}
        alt=""
        className="pointer-events-none absolute bottom-0 left-[calc(75%-16px)] top-[2.5px] block h-[calc(100%-2.5px)] w-px"
        aria-hidden
      />
      <button
        type="button"
        onClick={onClose}
        className="absolute bottom-0 right-0 top-0 w-[calc(25%+15px)]"
        aria-label="Close menu"
      />
    </div>
  )
}
