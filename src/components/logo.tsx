/**
 * The site mark: crossed swords in a thin ring. Stroke-based so it follows
 * `currentColor` in light and dark; used in the nav, footer, and favicon.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="10" strokeOpacity={0.35} />
      <path d="M7 17 17 7" />
      <path d="M17 17 7 7" />
      <path d="M8.7 13.1l2.2 2.2" />
      <path d="M13.1 13.1l2.2 2.2" />
      <circle cx="6.4" cy="17.6" r={0.9} />
      <circle cx="17.6" cy="17.6" r={0.9} />
    </svg>
  )
}
