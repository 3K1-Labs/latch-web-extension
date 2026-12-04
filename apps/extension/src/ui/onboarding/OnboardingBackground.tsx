import burstUrl from 'url:../../../assets/onboarding/web/welcome/bg/burst.svg'
import coinGreenUrl from 'url:../../../assets/onboarding/web/welcome/bg/coin-green.svg'
import coinLatchGreenUrl from 'url:../../../assets/onboarding/web/welcome/bg/coin-latch-green.svg'
import coinOrangeUrl from 'url:../../../assets/onboarding/web/welcome/bg/coin-orange.svg'
import coinYellowUrl from 'url:../../../assets/onboarding/web/welcome/bg/coin-yellow.svg'
import starUrl from 'url:../../../assets/onboarding/web/welcome/bg/star.svg'
import vector19Url from 'url:../../../assets/onboarding/web/welcome/bg/vector-19.svg'
import vector2Url from 'url:../../../assets/onboarding/web/welcome/bg/vector-2.svg'
import stellarLogoUrl from 'url:../../../assets/onboarding/web/welcome/coin-stellar-logo.png'
import usdtLogoUrl from 'url:../../../assets/onboarding/web/welcome/coin-usdt-logo.png'

import { DesignBox, DesignImage } from './components/DesignImage'

/** Figma `Desktop - 134` (1433:16373) page fill. */
const ONBOARDING_BG = '#fffdf4'

/**
 * Figma frame is 1440×1024 with the onboarding card centred at (727, 563.5).
 * The decor canvas is pinned so that point sits on the page centre, which is
 * where `OnboardingLayout` centres every card — coins keep their place
 * relative to the card at any viewport size.
 */
const CANVAS_W = 1440
const CANVAS_H = 1024
const CARD_CENTER_X = 727
const CARD_CENTER_Y = 563.5

/** Figma's exported frame transform / its inverse for the animated coin groups. */
const COIN_YELLOW_FRAME =
  'matrix(-0.9959095120429993, -0.09035612642765045, -0.09035612642765045, 0.9959095120429993, 0, 0)'
const COIN_YELLOW_CONTENT =
  'matrix(-0.9959095262240195, -0.09035612771425534, -0.09035612771425534, 0.9959095262240195, 138.86763461998518, 0.7131526149078127)'
const COIN_GREEN_FRAME =
  'matrix(0.9933028817176819, -0.11553922295570374, 0.11553922295570374, 0.9933028817176819, 0, 0)'
const COIN_GREEN_CONTENT =
  'matrix(0.993302954358067, 0.11553923140510403, -0.11553923140510403, 0.993302954358067, 1.8221518948946596, -15.665231960406004)'
const COIN_ORANGE =
  'matrix(0.966351330280304, -0.2572256624698639, 0.2572256624698639, 0.966351330280304, 0, 0)'

/**
 * Shared onboarding page background: cream fill + floating coins
 * (Figma 1826:34839). Used behind every onboarding step.
 */
export function OnboardingBackground() {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{ background: ONBOARDING_BG }}
      aria-hidden
    >
      <div
        className="absolute"
        style={{
          width: CANVAS_W,
          height: CANVAS_H,
          left: `calc(50% - ${CARD_CENTER_X}px)`,
          top: `calc(50% - ${CARD_CENTER_Y}px)`,
        }}
      >
        <LeftDecor />
        <RightDecor />
      </div>
    </div>
  )
}

/** Figma 1826:34840 */
function LeftDecor() {
  return (
    <>
      {/* 1826:34859 — floating yellow Stellar coin */}
      <DesignBox
        left={79.48}
        top={215.48}
        width={138.3640359407898}
        height={98.83087422648305}
        className="animate-onboardingCoinFloatA motion-reduce:animate-none"
      >
        <div
          className="relative flex-none"
          style={{ width: 131.007232666, height: 87.35087585449219, transform: COIN_YELLOW_FRAME }}
        >
          <div
            className="absolute left-0 top-0 origin-top-left"
            style={{
              width: 131.007232666,
              height: 87.35087585449219,
              transform: COIN_YELLOW_CONTENT,
            }}
          >
            <DesignImage
              src={coinYellowUrl}
              left={2.68}
              top={1.33}
              boxWidth={132.997}
              boxHeight={96.17}
              width={120.015}
              height={59.502}
              transform="rotate(19.51deg)"
            />
            <DesignImage
              src={stellarLogoUrl}
              cover
              left={52.78}
              top={25.06}
              boxWidth={48.153}
              boxHeight={49.005}
              width={38.962}
              height={38.962}
              transform="rotate(-162.65deg) skewX(33.69deg) scale(1, -0.83)"
            />
          </div>
        </div>
      </DesignBox>

      {/* 1826:34862 — green Latch coin */}
      <DesignImage
        src={coinLatchGreenUrl}
        left={167.48}
        top={706.48}
        boxWidth={95.541}
        boxHeight={89.777}
        width={95.541}
        height={89.777}
      />

      {/* 1826:34868 — Star */}
      <DesignImage
        src={starUrl}
        left={-44.5}
        top={490.09}
        boxWidth={37.7849}
        boxHeight={72.8305}
        width={37.7849}
        height={72.8305}
      />

      {/* 1826:34871 */}
      <DesignImage
        src={vector19Url}
        left={-208.51}
        top={787.48}
        boxWidth={189.044}
        boxHeight={149.307}
        width={189.044}
        height={149.307}
      />
    </>
  )
}

/** Figma 1826:34872 */
function RightDecor() {
  return (
    <>
      {/* 1826:34891 — floating green USDT coin (partly behind the card) */}
      <DesignBox
        left={889.48}
        top={450.48}
        width={149.47155438535265}
        height={135.16653546119778}
        className="animate-onboardingCoinFloatB motion-reduce:animate-none"
      >
        <div
          className="relative flex-none"
          style={{ width: 136.497802734375, height: 120.20068359375, transform: COIN_GREEN_FRAME }}
        >
          <div
            className="absolute left-0 top-0 origin-top-left"
            style={{
              width: 136.497802734375,
              height: 120.20068359375,
              transform: COIN_GREEN_CONTENT,
            }}
          >
            <DesignImage
              src={coinGreenUrl}
              left={136.497802734375 / 2 - 60.2}
              top={3.99}
              boxWidth={133.378}
              boxHeight={127.188}
              width={123.483}
              height={61.221}
              transform="rotate(-40.97deg)"
            />
            <DesignImage
              src={usdtLogoUrl}
              cover
              left={136.497802734375 / 2 - 43.93}
              top={40.25}
              boxWidth={100.4}
              boxHeight={46.785}
              width={55.857}
              height={55.857}
              transform="rotate(17.51deg) skewX(-40.03deg) scale(1, 0.77)"
            />
          </div>
        </div>
      </DesignBox>

      {/* 1826:34894 — grey burst */}
      <DesignImage
        src={burstUrl}
        left={1074.48}
        top={226.48}
        boxWidth={117.576}
        boxHeight={111.111}
        width={117.576}
        height={111.111}
      />

      {/* 1826:34903 — floating orange coin */}
      <DesignBox
        left={1140.48}
        top={859.49}
        width={83.71}
        height={66.326}
        className="animate-onboardingCoinFloatC motion-reduce:animate-none"
      >
        <div
          className="relative flex-none"
          style={{ width: 73.568, height: 49.053, transform: COIN_ORANGE }}
        >
          <img
            src={coinOrangeUrl}
            alt=""
            draggable={false}
            className="absolute inset-0 block size-full max-w-none"
          />
        </div>
      </DesignBox>

      {/* 1826:34906 — mostly hidden behind the card */}
      <DesignImage
        src={vector2Url}
        left={898.27}
        top={817.33}
        boxWidth={45.5288}
        boxHeight={45.3423}
        width={45.5288}
        height={45.3423}
      />
    </>
  )
}

export { ONBOARDING_BG }
