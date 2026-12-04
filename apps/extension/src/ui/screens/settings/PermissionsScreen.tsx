import { FlowPage } from '../../components/page/FlowPage'
import { AddressBookAddButton } from './AddressBookAddButton'
import { AddressBookEmptyState } from './AddressBookEmptyState'
import { PermissionsPopulatedState } from './PermissionsPopulatedState'
import type { SessionKeyPermission } from './permissions/types'

/** Session keys. No Figma frame; follows the redesigned settings pages. */
export function PermissionsScreen({
  onBack,
  onAdd,
  sessions,
}: {
  onBack: () => void
  onAdd: () => void
  sessions: SessionKeyPermission[]
}) {
  return (
    <FlowPage
      title="Permissions"
      onBack={onBack}
      rightAction={<AddressBookAddButton onClick={onAdd} ariaLabel="Add permission" />}
    >
      {sessions.length === 0 ? (
        <AddressBookEmptyState
          title="No Permissions Yet!"
          subtitle={'Tap the "Add Icon" to get started.'}
        />
      ) : (
        <PermissionsPopulatedState sessions={sessions} />
      )}
    </FlowPage>
  )
}
