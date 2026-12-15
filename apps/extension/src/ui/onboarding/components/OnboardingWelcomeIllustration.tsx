import coinBlueUrl from 'url:../../../../assets/onboarding/web/welcome/card/coin-blue.svg'
import coinGreenUrl from 'url:../../../../assets/onboarding/web/welcome/card/coin-green.svg'
import coinYellowUrl from 'url:../../../../assets/onboarding/web/welcome/card/coin-yellow.svg'
import dotUrl from 'url:../../../../assets/onboarding/web/welcome/card/dot.svg'
import mascotUrl from 'url:../../../../assets/onboarding/web/welcome/card/mascot.svg'
import moneyUrl from 'url:../../../../assets/onboarding/web/welcome/card/money.svg'
import sparkleUrl from 'url:../../../../assets/onboarding/web/welcome/card/sparkle.svg'
import walletUrl from 'url:../../../../assets/onboarding/web/welcome/card/wallet.svg'
import stellarLogoUrl from 'url:../../../../assets/onboarding/web/welcome/coin-stellar-logo.png'
import usdcLogoUrl from 'url:../../../../assets/onboarding/web/welcome/coin-usdc-logo.png'
import usdtLogoUrl from 'url:../../../../assets/onboarding/web/welcome/coin-usdt-logo.png'

import { DesignBox, DesignImage } from './DesignImage'

/** Figma 1433:16388 — meditating mascot with floating coins, 299.843×329. */
export function OnboardingWelcomeIllustration({ className = '' }: { className?: string }) {
  return (
    <div className={['relative h-[329px] w-[299.843px]', className].join(' ')} aria-hidden>
      <img
        src={mascotUrl}
        alt=""
        draggable={false}
        className="absolute left-0 top-[29.57px] block h-[299.426px] w-[299.843px] max-w-none"
      />

      {/* 1433:16400 — USDC coin */}
      <DesignImage
        src={coinBlueUrl}
        left={59.15}
        top={28.75}
        boxWidth={36.153}
        boxHeight={51.105}
        width={46.274}
        height={22.942}
        transform="rotate(-108.05deg) scale(1, -1)"
      />
      <DesignImage
        src={usdcLogoUrl}
        cover
        left={67.04}
        top={42.05}
        boxWidth={22.412}
        boxHeight={22.849}
        width={17.484}
        height={17.484}
        transform="rotate(21.8deg) skewX(42.5deg) scale(1, 0.74)"
      />

      {/* 1433:16403 — USDT coin */}
      <DesignImage
        src={coinGreenUrl}
        left={175.36}
        top={33.65}
        boxWidth={53.603}
        boxHeight={45.194}
        width={48.17}
        height={23.882}
        transform="rotate(-30.83deg)"
      />
      <DesignImage
        src={usdtLogoUrl}
        cover
        left={182.62}
        top={45.52}
        boxWidth={39.458}
        boxHeight={18.387}
        width={21.79}
        height={21.79}
        transform="rotate(27.65deg) skewX(-40.03deg) scale(1, 0.77)"
      />

      {/* 1433:16406 — Stellar coin */}
      <DesignImage
        src={coinYellowUrl}
        left={114.49}
        top={0.56}
        boxWidth={55.677}
        boxHeight={40.26}
        width={50.243}
        height={24.909}
        transform="rotate(160.49deg) scale(1, -1)"
      />
      <DesignImage
        src={stellarLogoUrl}
        cover
        left={129.03}
        top={10.49}
        boxWidth={20.159}
        boxHeight={20.515}
        width={16.311}
        height={16.311}
        transform="rotate(-17.35deg) skewX(-33.69deg) scale(1, 0.83)"
      />

      {/* 1433:16409 / 1433:16412 — sparkles */}
      <img
        src={sparkleUrl}
        alt=""
        draggable={false}
        className="absolute left-[269.45px] top-[56.68px] block size-[15.609px] max-w-none"
      />
      <img
        src={dotUrl}
        alt=""
        draggable={false}
        className="absolute left-[67.36px] top-[98.58px] block size-[6.572px] max-w-none"
      />

      {/* 1433:16414 — wallet icon */}
      <DesignBox left={236.59} top={103.51} width={38.716} height={38.716}>
        <div
          className="relative size-[33.681px] flex-none overflow-clip"
          style={{ transform: 'rotate(-9.37deg)' }}
        >
          <div className="absolute inset-[12.5%_5.21%_14.58%_8.33%]">
            <img
              src={walletUrl}
              alt=""
              draggable={false}
              className="absolute inset-0 block size-full max-w-none"
            />
          </div>
        </div>
      </DesignBox>

      {/* 1433:16418 — money icon */}
      <DesignBox left={9.86} top={98.58} width={47.632} height={47.632}>
        <div
          className="relative size-[33.681px] flex-none overflow-clip"
          style={{ transform: 'rotate(45.14deg)' }}
        >
          <div className="absolute inset-[-15.31%_-14.55%_-14.36%_-15.12%]">
            <img
              src={moneyUrl}
              alt=""
              draggable={false}
              className="absolute inset-0 block size-full max-w-none"
            />
          </div>
        </div>
      </DesignBox>
    </div>
  )
}
