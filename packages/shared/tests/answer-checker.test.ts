import { describe, expect, test } from 'bun:test'

import {
  convertListeningRawScoreToBand,
  convertReadingRawScoreToBand,
  isAnswerCorrect,
  isAnswerCorrectAgainstAny,
  normalizeAnswerForComparison,
  normalizeMultiAnswerForComparison,
} from '../src/answer-checker'

describe('answer checker', () => {
  test('ignores casing and surrounding or repeated whitespace', () => {
    expect(isAnswerCorrect('  NeW   ZeAlAnD ', 'new zealand')).toBe(true)
    expect(isAnswerCorrect('a', 'A')).toBe(true)
  })

  test('accepts Arabic numbers for canonical Roman numerals', () => {
    expect(isAnswerCorrect('1', 'i')).toBe(true)
    expect(isAnswerCorrect('IX', '9')).toBe(true)
    expect(isAnswerCorrect('004', 'iv')).toBe(true)
  })

  test('does not treat invalid Roman text as a number', () => {
    expect(normalizeAnswerForComparison('IIII')).toBe('iiii')
    expect(isAnswerCorrect('4', 'IIII')).toBe(false)
    expect(isAnswerCorrect('100', 'C')).toBe(false)
  })

  test('keeps punctuation meaningful', () => {
    expect(isAnswerCorrect('A, C', 'A C')).toBe(false)
  })

  test('never accepts an empty student answer', () => {
    expect(isAnswerCorrect('', '')).toBe(false)
    expect(isAnswerCorrect('   ', 'A')).toBe(false)
  })

  test('normalizes unordered multiple-choice answers', () => {
    const options = { mode: 'unordered-set' } as const

    for (const answer of ['ABC', 'A,B,C', 'A B C', 'A;B;C', 'A/B/C', 'CBA']) {
      expect(isAnswerCorrect(answer, 'A, B, C', options)).toBe(true)
    }

    expect(normalizeMultiAnswerForComparison('IX, 004')).toEqual(['4', '9'])
    expect(isAnswerCorrect('AAB', 'AB', options)).toBe(false)
    expect(isAnswerCorrect('ABCD', 'ABC', options)).toBe(false)
  })

  test('checks accepted alternate answers', () => {
    expect(
      isAnswerCorrectAgainstAny('NZ', ['New Zealand', 'nz', 'Aotearoa']),
    ).toBe(true)
  })
})

describe('reading band conversion', () => {
  test('uses every Academic threshold', () => {
    const thresholds = [
      [40, 9],
      [39, 9],
      [38, 8.5],
      [37, 8.5],
      [35, 8],
      [33, 7.5],
      [30, 7],
      [27, 6.5],
      [23, 6],
      [20, 5.5],
      [16, 5],
      [13, 4.5],
      [10, 4],
      [7, 3.5],
      [5, 3],
      [3, 2.5],
      [2, 2],
      [1, 1],
      [0, 0],
    ] as const

    for (const [score, band] of thresholds) {
      expect(convertReadingRawScoreToBand(score, 'academic')).toBe(band)
    }
  })

  test('uses every General Training threshold', () => {
    const thresholds = [
      [40, 9],
      [39, 8.5],
      [38, 8],
      [36, 7.5],
      [34, 7],
      [32, 6.5],
      [30, 6],
      [27, 5.5],
      [23, 5],
      [19, 4.5],
      [15, 4],
      [12, 3.5],
      [8, 3],
      [5, 2.5],
      [2, 2],
      [1, 1],
      [0, 0],
    ] as const

    for (const [score, band] of thresholds) {
      expect(convertReadingRawScoreToBand(score, 'general_training')).toBe(band)
    }
  })

  test('rejects scores outside a standard 40-question test', () => {
    expect(convertReadingRawScoreToBand(-1, 'academic')).toBeNull()
    expect(convertReadingRawScoreToBand(41, 'general_training')).toBeNull()
    expect(convertReadingRawScoreToBand(7.5, 'academic')).toBeNull()
  })
})

describe('listening band conversion', () => {
  test('uses every Listening threshold', () => {
    const thresholds = [
      [40, 9],
      [39, 9],
      [38, 8.5],
      [37, 8.5],
      [35, 8],
      [32, 7.5],
      [30, 7],
      [26, 6.5],
      [23, 6],
      [18, 5.5],
      [16, 5],
      [13, 4.5],
      [10, 4],
      [8, 3.5],
      [6, 3],
      [4, 2.5],
      [2, 2],
      [1, 1],
      [0, 0],
    ] as const

    for (const [score, band] of thresholds) {
      expect(convertListeningRawScoreToBand(score)).toBe(band)
    }
  })

  test('rejects scores outside a standard 40-question test', () => {
    expect(convertListeningRawScoreToBand(-1)).toBeNull()
    expect(convertListeningRawScoreToBand(41)).toBeNull()
    expect(convertListeningRawScoreToBand(7.5)).toBeNull()
  })
})
