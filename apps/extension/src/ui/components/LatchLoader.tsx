import logoMarkUrl from 'url:../../../assets/loading/logo-mark.svg'
import ringInnerUrl from 'url:../../../assets/loading/ring-inner.svg'
import ringOuterUrl from 'url:../../../assets/loading/ring-outer.svg'

/**
 * Figma `Frame 2147229363` (1775:27674) — 135×135. The coin lights up and the rings spread out
 * from it, settling on the design before a ripple leaves the edge (`.latch-loader-*` in style.css).
 */
export function LatchLoader() {
  return (
    <div className="relative size-[135px] shrink-0" aria-hidden>
      <img
        src={ringOuterUrl}
        alt=""
        className="latch-loader-ripple absolute left-0 top-0 block size-[135px] max-w-none"
      />
      <img
        src={ringOuterUrl}
        alt=""
        className="latch-loader-ring-outer absolute left-0 top-0 block size-[135px] max-w-none"
      />
      <img
        src={ringInnerUrl}
        alt=""
        className="latch-loader-ring-inner absolute left-[14.79px] top-[14.79px] block size-[105.411px] max-w-none"
      />
      <div className="latch-loader-core absolute left-[27.74px] top-[27.74px] size-[81.159px] overflow-clip rounded-full bg-[#ffc508]">
        <img
          src={logoMarkUrl}
          alt=""
          className="latch-loader-logo absolute left-[17.72px] top-[27.98px] block h-[24.062px] w-[44.777px] max-w-none"
        />
      </div>
    </div>
  )
}
