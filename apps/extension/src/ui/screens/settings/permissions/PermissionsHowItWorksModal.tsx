import { BottomSheet } from '../../../components/page/BottomSheet'

const SECTIONS = [
  {
    title: 'Temporary Keys',
    text: 'When you connect an app, Latch creates a temporary Session Key that can act on your behalf.',
  },
  {
    title: 'Strict Limits',
    text: 'These keys cannot transfer your full balance or change settings. They are strictly bound to limits you approve.',
  },
  {
    title: 'Auto-Expiration',
    text: 'You never have to remember to disconnect. Sessions expire automatically and revoke themselves.',
  },
]

export function PermissionsHowItWorksModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean
  onClose: () => void
}) {
  return (
    <BottomSheet isOpen={isOpen} title="How permissions work" onClose={onClose}>
      <div className="flex w-full flex-col gap-5">
        {SECTIONS.map(({ title, text }) => (
          <div key={title} className="flex w-full flex-col gap-1">
            <p className="text-[16px] font-medium leading-6 text-white">{title}</p>
            <p className="text-[14px] font-normal leading-[22px] text-[#706f6f]">{text}</p>
          </div>
        ))}
      </div>
    </BottomSheet>
  )
}
