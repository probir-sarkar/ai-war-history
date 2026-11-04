import { describe, expect, it } from 'vitest'
import { isoTemporalCoverage } from './dates'

describe('isoTemporalCoverage', () => {
  it('pads a plain historical year to four digits', () => {
    expect(isoTemporalCoverage(1544)).toBe('1544')
    expect(isoTemporalCoverage(44)).toBe('0044')
    expect(isoTemporalCoverage(2026)).toBe('2026')
  })

  it('maps BC years across the ISO 8601 year-zero boundary', () => {
    // ISO 8601 has a year 0000; it is 1 BC, so every earlier year shifts by one.
    expect(isoTemporalCoverage(-1)).toBe('0000')
    expect(isoTemporalCoverage(-44)).toBe('-0043')
    expect(isoTemporalCoverage(-480)).toBe('-0479')
  })

  it('returns null when there is no year to encode', () => {
    expect(isoTemporalCoverage(0)).toBeNull()
    expect(isoTemporalCoverage(12.5)).toBeNull()
    expect(isoTemporalCoverage(Number.NaN)).toBeNull()
  })
})
