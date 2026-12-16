/** URL slug helpers for war paths: `/wars/{id}-{slug}`. */

/**
 * Slug for a war name — lowercase, diacritic-free, dash-separated.
 * Names with no usable characters (e.g. non-Latin scripts) slug to ''.
 */
export function slugify(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * Canonical war path segment: `{id}-{slug}`. The numeric prefix keeps the
 * URL unique and stable (war names repeat across history); the slug adds
 * the keywords. Names that slug to nothing fall back to the bare id.
 */
export function warSegment(id: number, name: string): string {
  const slug = slugify(name)
  return slug ? `${id}-${slug}` : String(id)
}

/** Numeric id of a `$warId` param (`'7'`, `'7-world-war-ii'`); else null. */
export function warIdFromSegment(segment: string): number | null {
  const match = /^(\d+)(?:-[a-z0-9-]*)?$/.exec(segment)
  return match ? Number(match[1]) : null
}
