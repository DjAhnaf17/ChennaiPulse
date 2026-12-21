import type {SVGProps} from 'react'

type IconProps = SVGProps<SVGSVGElement> & {size?: number}

function svgBase(size = 18, props?: IconProps): SVGProps<SVGSVGElement> {
  const {size: _ignored, ...rest} = props ?? {}
  return {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
    ...rest,
  }
}

export function BrandPulse(props: IconProps) {
  return (
    <svg width={props.size ?? 34} height={(props.size ?? 34) * 0.8} viewBox="0 0 38 30" fill="none" aria-hidden="true" className={props.className}>
      <path d="M2 16H9L14 4L21 26L26 11L30 16H36" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export const ArrowUpRight = (p: IconProps) => (
  <svg {...svgBase(p.size, p)}>
    <path d="M7 17 17 7" />
    <path d="M7 7h10v10" />
  </svg>
)

export const ArrowRight = (p: IconProps) => (
  <svg {...svgBase(p.size, p)}>
    <path d="M5 12h14" />
    <path d="m12 5 7 7-7 7" />
  </svg>
)

export const ArrowDown = (p: IconProps) => (
  <svg {...svgBase(p.size, p)}>
    <path d="M12 5v14" />
    <path d="m19 12-7 7-7-7" />
  </svg>
)

export const PlayIcon = (p: IconProps) => (
  <svg {...svgBase(p.size, p)}>
    <polygon points="6 4 20 12 6 20 6 4" fill="currentColor" stroke="none" />
  </svg>
)

export const PauseIcon = (p: IconProps) => (
  <svg {...svgBase(p.size, p)}>
    <rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none" />
    <rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none" />
  </svg>
)

export const RotateIcon = (p: IconProps) => (
  <svg {...svgBase(p.size, p)}>
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
  </svg>
)

export const DownloadIcon = (p: IconProps) => (
  <svg {...svgBase(p.size, p)}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" x2="12" y1="15" y2="3" />
  </svg>
)

export const CopyIcon = (p: IconProps) => (
  <svg {...svgBase(p.size, p)}>
    <rect width="14" height="14" x="8" y="8" rx="2" />
    <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
  </svg>
)

export const CheckIcon = (p: IconProps) => (
  <svg {...svgBase(p.size, p)}>
    <path d="M20 6 9 17l-5-5" />
  </svg>
)

export const RainIcon = (p: IconProps) => (
  <svg {...svgBase(p.size, p)}>
    <path d="M4 14.9A7 7 0 1 1 15.7 8h1.8a4.5 4.5 0 0 1 2.5 8.2" />
    <path d="M16 14v6" />
    <path d="M8 14v6" />
    <path d="M12 16v6" />
  </svg>
)

export const SunIcon = (p: IconProps) => (
  <svg {...svgBase(p.size, p)}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4" />
  </svg>
)

export const MapPinIcon = (p: IconProps) => (
  <svg {...svgBase(p.size, p)}>
    <path d="M20 10c0 5-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 15 4 10a8 8 0 0 1 16 0" />
    <circle cx="12" cy="10" r="3" />
  </svg>
)

export const LayersIcon = (p: IconProps) => (
  <svg {...svgBase(p.size, p)}>
    <path d="m12.8 2.2-10 4.2a1 1 0 0 0 0 1.8l8.6 3.9a2 2 0 0 0 1.6 0l8.6-3.9a1 1 0 0 0 0-1.8l-8.6-3.9a2 2 0 0 0-.2-.3z" />
    <path d="m2 12 8.6 3.9a2 2 0 0 0 1.6 0L22 12" />
    <path d="m2 17 8.6 3.9a2 2 0 0 0 1.6 0L22 17" />
  </svg>
)

export const CpuIcon = (p: IconProps) => (
  <svg {...svgBase(p.size, p)}>
    <rect x="6" y="6" width="12" height="12" rx="2" />
    <path d="M9 1v3m6-3v3M9 20v3m6-3v3M20 9h3m-3 6h3M1 9h3m-3 6h3" />
  </svg>
)

export const TrendingIcon = (p: IconProps) => (
  <svg {...svgBase(p.size, p)}>
    <path d="m22 7-8.5 8.5-5-5L2 17" />
    <path d="M16 7h6v6" />
  </svg>
)

export const ShieldIcon = (p: IconProps) => (
  <svg {...svgBase(p.size, p)}>
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
)

export const DatabaseIcon = (p: IconProps) => (
  <svg {...svgBase(p.size, p)}>
    <ellipse cx="12" cy="5" rx="9" ry="3" />
    <path d="M3 5v14a9 3 0 0 0 18 0V5" />
    <path d="M3 12a9 3 0 0 0 18 0" />
  </svg>
)

export const TerminalIcon = (p: IconProps) => (
  <svg {...svgBase(p.size, p)}>
    <polyline points="4 17 10 11 4 5" />
    <line x1="12" x2="20" y1="19" y2="19" />
  </svg>
)

export const AlertIcon = (p: IconProps) => (
  <svg {...svgBase(p.size, p)}>
    <circle cx="12" cy="12" r="10" />
    <line x1="12" x2="12" y1="8" y2="12" />
    <line x1="12" x2="12.01" y1="16" y2="16" />
  </svg>
)

export const ActivityIcon = (p: IconProps) => (
  <svg {...svgBase(p.size, p)}>
    <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
  </svg>
)
