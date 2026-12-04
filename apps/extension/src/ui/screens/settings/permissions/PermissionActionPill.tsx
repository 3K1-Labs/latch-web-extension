import type { PermissionAction } from './types'

export function PermissionActionPill({ action }: { action: PermissionAction }) {
  return (
    <span className="shrink-0 whitespace-nowrap rounded-full bg-[rgba(118,177,1,0.16)] px-2 text-[12px] font-medium leading-5 text-[#8bb101]">
      {action}
    </span>
  )
}
