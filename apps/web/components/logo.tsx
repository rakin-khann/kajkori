import type { HTMLAttributes, SVGProps } from "react";

/**
 * KajKori brand assets.
 * The lettermark is a custom geometric K: vertical stem + diagonal arm, with
 * the lower leg drawn as a check stroke (work → task completed → progress).
 * Single-weight strokes, round caps, legible at 24px, no gradients required.
 */

const MARK_PATHS = (
  <>
    {/* stem */}
    <rect x="8.5" y="8.5" width="10.5" height="47" rx="5.25" fill="currentColor" />
    {/* upper arm — action reaching up/right */}
    <path
      d="M24.5 33.5 L45 9.5"
      stroke="currentColor"
      strokeWidth="10.5"
      strokeLinecap="round"
      fill="none"
    />
    {/* lower leg as a check stroke — task completed */}
    <path
      d="M24.5 33.5 L37.5 48.5 L56.5 24.5"
      stroke="currentColor"
      strokeWidth="10.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  </>
);

/** Icon-only mark on a brand tile (app icon style). */
export function KajKoriMark({
  size = 40,
  tile = true,
  background = "#2B54F6",
  color = "#FFFFFF",
  ...p
}: {
  size?: number;
  tile?: boolean;
  background?: string;
  color?: string;
} & SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} role="img" aria-label="KajKori">
      {tile && <rect x="0" y="0" width="64" height="64" rx="15" fill={background} />}
      <g color={color}>{MARK_PATHS}</g>
    </svg>
  );
}

/** Horizontal lockup: mark + wordmark + Bengali tagline. */
export function KajKoriLogo({
  size = 40,
  compact = false,
  ...p
}: { size?: number; compact?: boolean } & HTMLAttributes<HTMLSpanElement>) {
  return (
    <span className="brandLockup" {...p}>
      <KajKoriMark size={size} />
      <span className="brandWord">
        <span className="brandName">
          Kaj<span>Kori</span>
        </span>
        {!compact && <small>কাজ হোক সহজে</small>}
      </span>
    </span>
  );
}

/** Full primary logo (mark + wordmark) as a standalone SVG file-friendly export. */
export function KajKoriPrimaryLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 300 72" role="img" aria-label="KajKori — কাজ হোক সহজে" {...props}>
      <rect x="2" y="4" width="64" height="64" rx="15" fill="#2B54F6" />
      <g color="#FFFFFF" transform="translate(2 4)">
        <rect x="8.5" y="8.5" width="10.5" height="47" rx="5.25" fill="currentColor" />
        <path d="M24.5 33.5 L45 9.5" stroke="currentColor" strokeWidth="10.5" strokeLinecap="round" fill="none" />
        <path
          d="M24.5 33.5 L37.5 48.5 L56.5 24.5"
          stroke="currentColor"
          strokeWidth="10.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </g>
      <text x="80" y="42" fontFamily="Manrope, Inter, sans-serif" fontWeight="800" fontSize="34" fill="#0F1B33">
        Kaj<tspan fill="#2B54F6">Kori</tspan>
      </text>
      <text x="81" y="62" fontFamily="'Hind Siliguri', sans-serif" fontWeight="500" fontSize="15" fill="#6B7A93">
        কাজ হোক সহজে
      </text>
    </svg>
  );
}
