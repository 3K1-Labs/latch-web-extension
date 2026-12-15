import React from 'react'

import addIconUrl from 'url:../../../../assets/address-book/icon-add.svg'

/** Round "+" in the Address Book header (Figma 914:33644). Opens the add-address form. */
export function AddressBookAddButton({
  onClick,
  ariaLabel = 'Add address',
}: {
  onClick: () => void
  ariaLabel?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className="relative size-10 shrink-0 overflow-clip rounded-[40px] border-2 border-solid border-[#1a1a1a] bg-[#1a1a1a] shadow-[-1px_8px_18.7px_0px_rgba(126,126,126,0.12)]"
    >
      <img
        src={addIconUrl}
        alt=""
        className="absolute left-1/2 top-1/2 block size-5 -translate-x-1/2 -translate-y-1/2"
        aria-hidden
      />
    </button>
  )
}
