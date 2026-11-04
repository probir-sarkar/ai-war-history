/**
 * ISO 8601 representation of a bare year, for `temporalCoverage`.
 *
 * The archive stores only a year for each battle, so the markup must say
 * "1544" rather than invent a month and day. ISO 8601 allows the reduced
 * `YYYY` form for exactly this case, and it is what `temporalCoverage`
 * expects — unlike Event.startDate, which Google requires in full
 * `YYYY-MM-DD` precision.
 *
 * Years before 1 AD use the expanded signed form: ISO year 0000 is 1 BC,
 * so 44 BC is written -0043.
 */
export function isoTemporalCoverage(year: number): string | null {
  if (!Number.isInteger(year) || year === 0) return null
  if (year > 0) return String(year).padStart(4, '0')

  const isoYear = year + 1
  if (isoYear === 0) return '0000'
  return `-${String(Math.abs(isoYear)).padStart(4, '0')}`
}
