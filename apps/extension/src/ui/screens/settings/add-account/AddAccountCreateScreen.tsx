import { LoadingScreen } from '../../../components/LoadingScreen'
import { OnboardingPillButton } from '../../../onboarding/components/OnboardingPillButton'
import { ACCOUNT_NAME_MAX_LENGTH } from '../account/AccountNameScreen'
import { SETTINGS_FIELD_CLASS, SettingsFormField } from '../SettingsFormField'
import { SettingsPageHeader } from '../SettingsPageHeader'
import { AccountPicturePicker } from './AccountPicturePicker'

/**
 * Create Account (Figma 932:26752). The design has no submit control; "Create Smart Account"
 * is the standard white pill pinned to the bottom, enabled once a name is entered.
 */
export function AddAccountCreateScreen({
  surface,
  accountName,
  avatarUrl,
  onAccountNameChange,
  onPickAvatar,
  creating,
  onBack,
  onCreate,
}: {
  surface: 'popup' | 'sidepanel'
  accountName: string
  avatarUrl?: string
  onAccountNameChange: (name: string) => void
  onPickAvatar: (file: File) => void
  creating: boolean
  onBack: () => void
  onCreate: () => void
}) {
  const canCreate = accountName.trim().length > 0 && !creating

  return (
    <div
      className={[
        'relative flex h-full w-full min-h-0 flex-col bg-[#020202] px-6 pb-6',
        surface === 'sidepanel' ? 'pt-8' : 'pt-7',
      ].join(' ')}
    >
      <SettingsPageHeader title="Create Account" onBack={onBack} />

      <form
        className="mt-10 flex min-h-0 flex-1 flex-col"
        onSubmit={(e) => {
          e.preventDefault()
          if (canCreate) onCreate()
        }}
      >
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto">
          <AccountPicturePicker avatarUrl={avatarUrl} disabled={creating} onPick={onPickAvatar} />

          <SettingsFormField label="Account Name" htmlFor="add-account-name">
            <div className={SETTINGS_FIELD_CLASS}>
              {/* Unlike other settings fields, the design's example text is white. */}
              <input
                id="add-account-name"
                type="text"
                value={accountName}
                onChange={(e) => onAccountNameChange(e.target.value)}
                maxLength={ACCOUNT_NAME_MAX_LENGTH}
                disabled={creating}
                placeholder="e.g. Savings, Trading, Daily Use"
                autoComplete="off"
                className="h-6 min-w-0 flex-1 bg-transparent text-[16px] font-normal leading-6 text-white outline-none placeholder:text-white"
              />
            </div>
          </SettingsFormField>
        </div>

        <OnboardingPillButton type="submit" disabled={!canCreate} className="mt-4 shrink-0">
          Create Smart Account
        </OnboardingPillButton>
      </form>

      {creating ? (
        <LoadingScreen
          label="Creating Account..."
          description="Deploying your new Smart Account to the Stellar network. This only takes a moment."
        />
      ) : null}
    </div>
  )
}
