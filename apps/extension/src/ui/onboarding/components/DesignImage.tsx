import type { CSSProperties, ReactNode } from 'react'

/**
 * A Figma layer placed at an absolute `left`/`top` inside a `boxWidth × boxHeight`
 * bounding box, with the image (its own `width × height`) centred and transformed
 * the way Figma exports rotated / skewed layers.
 */
export function DesignImage({
  src,
  left,
  top,
  boxWidth,
  boxHeight,
  width,
  height,
  transform,
  cover = false,
  className = '',
}: {
  src: string
  left: number
  top: number
  boxWidth: number
  boxHeight: number
  width: number
  height: number
  transform?: string
  /** Raster logos use `object-cover`; vector SVGs render at their own size. */
  cover?: boolean
  className?: string
}) {
  return (
    <DesignBox left={left} top={top} width={boxWidth} height={boxHeight} className={className}>
      <div className="relative flex-none" style={{ width, height, transform }}>
        <img
          src={src}
          alt=""
          draggable={false}
          className={[
            'pointer-events-none absolute inset-0 block size-full max-w-none',
            cover ? 'object-cover' : '',
          ].join(' ')}
        />
      </div>
    </DesignBox>
  )
}

/** Absolute box that centres its children (Figma "flex items-center justify-center" wrapper). */
export function DesignBox({
  left,
  top,
  width,
  height,
  className = '',
  style,
  children,
}: {
  left: number
  top: number
  width: number
  height: number
  className?: string
  style?: CSSProperties
  children: ReactNode
}) {
  return (
    <div
      className={['absolute flex items-center justify-center', className].join(' ')}
      style={{ left, top, width, height, ...style }}
    >
      {children}
    </div>
  )
}
