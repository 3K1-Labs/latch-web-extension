import { FlowPage } from '../../components/page/FlowPage'
import { OnboardingPillButton } from '../../onboarding/components/OnboardingPillButton'
import { PermissionsInfoCard } from './permissions/PermissionsInfoCard'
import { PermissionsProgressDots } from './permissions/PermissionsProgressDots'
import {
  SETTINGS_FIELD_CLASS,
  SETTINGS_FIELD_INPUT_CLASS,
  SettingsFormField,
} from './SettingsFormField'

const FORM_ID = 'session-key-form'

export function CreateSessionKeyScreen({
  sessionName,
  onSessionNameChange,
  onBack,
  onContinue,
}: {
  sessionName: string
  onSessionNameChange: (name: string) => void
  onBack: () => void
  onContinue: (sessionName: string) => void
}) {
  const canContinue = sessionName.trim().length > 0

  return (
    <FlowPage
      title="Create Session Key"
      onBack={onBack}
      rightAction={<PermissionsProgressDots activeCount={1} />}
      footer={
        <OnboardingPillButton type="submit" form={FORM_ID} disabled={!canContinue}>
          Continue
        </OnboardingPillButton>
      }
    >
      <PermissionsInfoCard title="What is a Session Key?">
        Instead of giving an app full control, you create a temporary key that can only do exactly
        what you allow it to do. It automatically expires.
      </PermissionsInfoCard>

      <form
        id={FORM_ID}
        onSubmit={(e) => {
          e.preventDefault()
          if (canContinue) onContinue(sessionName.trim())
        }}
      >
        <SettingsFormField label="Session Name" htmlFor="session-name">
          <div className={SETTINGS_FIELD_CLASS}>
            <input
              id="session-name"
              type="text"
              value={sessionName}
              onChange={(e) => onSessionNameChange(e.target.value)}
              placeholder="Name your session"
              autoComplete="off"
              className={SETTINGS_FIELD_INPUT_CLASS}
            />
          </div>
        </SettingsFormField>
      </form>
    </FlowPage>
  )
}
