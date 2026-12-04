import { useId } from 'react'
import { WORDMARK_STACKED_PATHS, WORDMARK_STACKED_VIEWBOX as VB } from './wordmarkPaths'

interface Props {
  /** Photo shown inside the letters */
  src: string
  className?: string
  /** Accessible name of the logo (SEO/AT only, never typeset) */
  label?: string
}

/**
 * The stacked wordmark cut out of a photo — reference: overview/index.html .knock-logo.
 * Inline SVG with <clipPath> (transform on each <path>, no <g>) and an <image>; no CSS mask-image.
 * The SVG has no intrinsic size: always give it a width in CSS.
 */
export function KnockoutLogo({ src, className, label = 'Marlon Mello' }: Props) {
  const id = `wm-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  return (
    <svg
      className={className}
      viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`}
      role="img"
      aria-label={label}
    >
      <defs>
        <clipPath id={id}>
          {WORDMARK_STACKED_PATHS.map((p, i) => (
            <path key={i} transform={p.transform} d={p.d} />
          ))}
        </clipPath>
      </defs>
      <image
        href={src}
        x={VB.x}
        y={-1672}
        width={VB.w}
        height={7344}
        preserveAspectRatio="xMidYMid slice"
        clipPath={`url(#${id})`}
      />
    </svg>
  )
}
