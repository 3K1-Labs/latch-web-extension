import { OnboardingBackButton } from './components/OnboardingBackButton'
import { OnboardingCardLogo } from './components/OnboardingCardLogo'
import { OnboardingPasswordField } from './components/OnboardingPasswordField'
import { OnboardingPillButton } from './components/OnboardingPillButton'

const MIN_PASSWORD_LENGTH = 8

/**
 * Figma `Set Password` (845:24682) — 420×768. Password and confirmation on one screen;
 * Continue stays at 50% opacity until the password is long enough and both fields match.
 */
export function OnboardingSetPasswordCard({
  password,
  onPasswordChange,
  confirmPassword,
  onConfirmPasswordChange,
  busy,
  onBack,
  onContinue,
}: {
  password: string
  onPasswordChange: (value: string) => void
  confirmPassword: string
  onConfirmPasswordChange: (value: string) => void
  busy: boolean
  onBack: () => void
  onContinue: () => void
}) {
  const canContinue = password.length >= MIN_PASSWORD_LENGTH && confirmPassword === password

  return (
    <div className="relative h-[768px] w-[420px] overflow-clip rounded-[24px] bg-[#020202]">
      <OnboardingBackButton onClick={onBack} disabled={busy} />
      <OnboardingCardLogo />

      {/* 845:24693 */}
      <div className="absolute left-[calc(50%-0.08px)] top-[135px] flex w-[372px] -translate-x-1/2 flex-col items-center gap-1 text-center">
        <h1 className="whitespace-nowrap text-[24px] font-medium leading-8 text-white">
          Set Password
        </h1>
        <p className="w-[334px] text-[18px] font-normal leading-[26px] text-[#706f6f]">
          This is used to secure your wallet on all your devices.{' '}
          <span className="text-white">This cannot be recovered.</span>
        </p>
      </div>

      {/* 849:24841 + 1468:13441 */}
      <div className="absolute left-6 top-[263px] flex w-[372px] flex-col gap-6">
        <OnboardingPasswordField
          label="Password"
          value={password}
          onChange={onPasswordChange}
          autoFocus
          disabled={busy}
        />
        <OnboardingPasswordField
          label="Confirm Password"
          value={confirmPassword}
          onChange={onConfirmPasswordChange}
          disabled={busy}
        />
      </div>

      <OnboardingPillButton
        onClick={onContinue}
        disabled={!canContinue || busy}
        className="absolute left-6 top-[634px] !w-[372px]"
      >
        Continue
      </OnboardingPillButton>
    </div>
  )
}
