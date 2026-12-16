import { describe, expect, it } from 'vitest'
import { slugify, warSegment, warIdFromSegment } from './slug.ts'

describe('slugify', () => {
  it('lowercases and dashes multi-word names', () => {
    expect(slugify('World War II')).toBe('world-war-ii')
  })

  it('strips diacritics and punctuation', () => {
    expect(slugify('Franco-Prussian War (1870)')).toBe(
      'franco-prussian-war-1870',
    )
    expect(slugify('Åland War')).toBe('aland-war')
  })

  it('collapses runs of separators', () => {
    expect(slugify('War  —  of  the   Roses')).toBe('war-of-the-roses')
  })

  it('returns empty for names with no latin characters', () => {
    expect(slugify('汉楚之争')).toBe('')
  })
})

describe('warSegment', () => {
  it('prefixes the id for keyword-bearing URLs', () => {
    expect(warSegment(1, 'World War II')).toBe('1-world-war-ii')
  })

  it('falls back to the bare id when the slug is empty', () => {
    expect(warSegment(12, '汉楚之争')).toBe('12')
  })
})

describe('warIdFromSegment', () => {
  it('parses bare ids', () => {
    expect(warIdFromSegment('7')).toBe(7)
  })

  it('parses id-slug segments', () => {
    expect(warIdFromSegment('7-world-war-ii')).toBe(7)
  })

  it('accepts empty and stale slugs', () => {
    expect(warIdFromSegment('7-')).toBe(7)
    expect(warIdFromSegment('7-some-other-war')).toBe(7)
  })

  it('rejects non-numeric segments', () => {
    expect(warIdFromSegment('world-war-ii')).toBeNull()
    expect(warIdFromSegment('-7')).toBeNull()
  })
})
