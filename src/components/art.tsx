/**
 * Decorative line-art pieces — stroke-only, `currentColor`, no fills — used
 * for the hero emblem and empty states. All are aria-hidden; the surrounding
 * text carries the meaning.
 */

/** Laurel-ringed crossed swords: the home page hero emblem. */
export function EmblemArt({ className }: { className?: string }) {
  const leaves = [
    { x: 44, y: 196, r: -14 },
    { x: 57, y: 201, r: -7 },
    { x: 71, y: 205, r: -1 },
    { x: 85, y: 208, r: 5 },
    { x: 99, y: 210, r: 10 },
    { x: 113, y: 211, r: 14 },
  ]
  return (
    <svg
      viewBox="0 0 240 240"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="120" cy="110" r="96" strokeOpacity={0.25} />
      <circle cx="120" cy="110" r="86" strokeOpacity={0.12} />
      {/* crossed swords */}
      <path d="M78 158 162 62" strokeWidth={2} />
      <path d="M162 158 78 62" strokeWidth={2} />
      <path d="M97 117l20 20" strokeWidth={2} />
      <path d="M123 117l20 20" strokeWidth={2} />
      <circle cx="72" cy="168" r="4.5" strokeWidth={2} />
      <circle cx="168" cy="168" r="4.5" strokeWidth={2} />
      {/* laurel branches, mirrored */}
      <g strokeOpacity={0.55}>
        {leaves.map((l) => (
          <path
            key={`l${l.x}`}
            d="M0 0Q6 -7 12 0Q6 7 0 0"
            transform={`translate(${l.x} ${l.y}) rotate(${l.r})`}
          />
        ))}
        {leaves.map((l) => (
          <path
            key={`r${l.x}`}
            d="M0 0Q6 -7 12 0Q6 7 0 0"
            transform={`translate(${228 - l.x} ${l.y}) rotate(${-l.r})`}
          />
        ))}
        <path d="M40 192Q72 210 120 212" strokeOpacity={0.4} />
        <path d="M200 192Q168 210 120 212" strokeOpacity={0.4} />
      </g>
    </svg>
  )
}

/** A single sword planted in the ground: empty-state art. */
export function SwordGroundArt({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 90"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M14 74h92" strokeOpacity={0.4} />
      <path d="M60 22v36" />
      <path d="M48 50h24" />
      <path d="M60 58v8" />
      <circle cx="60" cy="70" r="3" />
      <path d="M22 74l-4-7M30 74l3-6" strokeOpacity={0.5} />
      <path d="M92 74l4-7M99 74l-3-6" strokeOpacity={0.5} />
    </svg>
  )
}

/** A broken column: page-not-found art. */
export function BrokenColumnArt({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 90"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M18 78h84" strokeOpacity={0.4} />
      <path d="M40 14h40" />
      <path d="M44 14v6M76 14v6" strokeOpacity={0.6} />
      <path d="M46 20v22l4-6 5 6 5-8 4 8 4-6v-16" />
      <path d="M46 20h28" strokeOpacity={0.6} />
      <path d="M50 42v14M70 42v14" />
      <path d="M46 56h28" />
      <path d="M84 74l6-7M94 72l-4-5" strokeOpacity={0.5} />
    </svg>
  )
}
