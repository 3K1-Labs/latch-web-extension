import { FlowPage } from '../../../components/page/FlowPage'
import { OnboardingPillButton } from '../../../onboarding/components/OnboardingPillButton'
import {
  SETTINGS_FIELD_CLASS,
  SETTINGS_FIELD_INPUT_CLASS,
  SettingsFormField,
} from '../SettingsFormField'

const FORM_ID = 'backup-passkey-name-form'

export function AddBackupPasskeyNameScreen({
  passkeyName,
  onPasskeyNameChange,
  onBack,
  onContinue,
}: {
  passkeyName: string
  onPasskeyNameChange: (name: string) => void
  onBack: () => void
  onContinue: () => void
}) {
  const canContinue = passkeyName.trim().length > 0

  return (
    <FlowPage
      title="Add Backup Passkey"
      intro="Name this passkey so you can tell it apart in your password manager. Create it on the device or key you want as your backup."
      onBack={onBack}
      footer={
        <OnboardingPillButton type="submit" form={FORM_ID} disabled={!canContinue}>
          Continue
        </OnboardingPillButton>
      }
    >
      <form
        id={FORM_ID}
        onSubmit={(e) => {
          e.preventDefault()
          if (canContinue) onContinue()
        }}
      >
        <SettingsFormField label="Passkey Name" htmlFor="backup-passkey-name">
          <div className={SETTINGS_FIELD_CLASS}>
            <input
              id="backup-passkey-name"
              type="text"
              value={passkeyName}
              onChange={(e) => onPasskeyNameChange(e.target.value)}
              maxLength={32}
              placeholder="Name your passkey"
              autoComplete="off"
              className={SETTINGS_FIELD_INPUT_CLASS}
            />
          </div>
        </SettingsFormField>
      </form>
    </FlowPage>
  )
}
