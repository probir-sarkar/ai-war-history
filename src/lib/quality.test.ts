import { describe, expect, it } from 'vitest'
import {
  battleDisplayYear,
  isMetaSummary,
  scaleLabel,
  usableSummary,
} from './quality.ts'

describe('scaleLabel', () => {
  it('maps the enrichment rubric to plain words', () => {
    expect(scaleLabel(1)).toBe('Skirmish or raid')
    expect(scaleLabel(6)).toBe('Campaign-scale operation')
  })

  it('returns null for missing or out-of-rubric values', () => {
    expect(scaleLabel(null)).toBeNull()
    expect(scaleLabel(0)).toBeNull()
    expect(scaleLabel(9)).toBeNull()
  })
})

describe('isMetaSummary', () => {
  it('flags prompt-referencing and refusal text', () => {
    expect(
      isMetaSummary(
        'The provided information contains contradictions, as it places this battle in World War II but lists the year as 1835.',
      ),
    ).toBe(true)
    expect(
      isMetaSummary(
        'Without reliable historical records, the specific events cannot be confirmed.',
      ),
    ).toBe(true)
  })

  it('passes real historical prose', () => {
    expect(
      isMetaSummary(
        'In 1944 Allied forces seized Moulmein after fierce urban combat, cutting the Japanese line of retreat along the Salween.',
      ),
    ).toBe(false)
  })
})

describe('usableSummary', () => {
  it('returns clean summaries and nulls meta ones', () => {
    expect(usableSummary('A decisive engagement.')).toBe(
      'A decisive engagement.',
    )
    expect(usableSummary('The provided information is unclear.')).toBeNull()
    expect(usableSummary(null)).toBeNull()
  })
})

describe('battleDisplayYear', () => {
  const span = { minYear: -207, maxYear: -194 }

  it('keeps years inside the war timespan', () => {
    expect(battleDisplayYear(-200, span)).toBe(-200)
  })

  it('corrects a BC sign flip whose magnitude fits the span', () => {
    expect(battleDisplayYear(207, span)).toBe(-207)
  })

  it('corrects an AD sign flip under an entirely-AD war', () => {
    expect(battleDisplayYear(-207, { minYear: 194, maxYear: 207 })).toBe(207)
  })

  it('nulls years that contradict the war outright', () => {
    expect(battleDisplayYear(1835, { minYear: 1939, maxYear: 1945 })).toBeNull()
  })

  it('passes years through when the span is unknown', () => {
    expect(battleDisplayYear(1835, null)).toBe(1835)
    expect(battleDisplayYear(1835, { minYear: null, maxYear: null })).toBe(1835)
  })
})
