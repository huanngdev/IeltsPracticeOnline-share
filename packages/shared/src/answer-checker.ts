const canonicalRomanNumeralPattern =
  /^(?=[MDCLXVI]+$)M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/

const romanDigitValues: Record<string, number> = {
  I: 1,
  V: 5,
  X: 10,
  L: 50,
  C: 100,
  D: 500,
  M: 1000,
}
const maxSupportedRomanNumeral = 50

export type AnswerComparisonMode = 'single' | 'unordered-set'
export type ReadingModule = 'academic' | 'general_training'

const readingBandThresholds: Record<
  ReadingModule,
  ReadonlyArray<readonly [minimumScore: number, band: number]>
> = {
  academic: [
    [39, 9],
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
  ],
  general_training: [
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
  ],
}

const listeningBandThresholds: ReadonlyArray<
  readonly [minimumScore: number, band: number]
> = [
  [39, 9],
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
]

function parseRomanNumeral(value: string) {
  const roman = value.toUpperCase()
  if (!canonicalRomanNumeralPattern.test(roman)) return null

  let total = 0

  for (let index = 0; index < roman.length; index += 1) {
    const current = romanDigitValues[roman[index] ?? ''] ?? 0
    const next = romanDigitValues[roman[index + 1] ?? ''] ?? 0
    total += current < next ? -current : current
  }

  return total <= maxSupportedRomanNumeral ? total : null
}

function parsePositiveInteger(value: string) {
  if (!/^\d+$/.test(value)) return null

  const parsed = Number(value)
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null
}

export function normalizeAnswerForComparison(answer: string) {
  const normalizedText = answer
    .normalize('NFKC')
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase('en')
  const numericValue =
    parsePositiveInteger(normalizedText) ?? parseRomanNumeral(normalizedText)

  return numericValue === null ? normalizedText : String(numericValue)
}

export function normalizeMultiAnswerForComparison(answer: string) {
  const normalized = answer.normalize('NFKC').trim().toLocaleLowerCase('en')

  if (!normalized) return []

  const hasSeparator = /[\s,;/|]/.test(normalized)
  const values = hasSeparator
    ? normalized.split(/[\s,;/|]+/)
    : /^[a-z]+$/.test(normalized) && normalized.length > 1
      ? Array.from(normalized)
      : [normalized]

  return values
    .filter(Boolean)
    .map(normalizeAnswerForComparison)
    .sort((left, right) => left.localeCompare(right, 'en'))
}

export function isAnswerCorrect(
  studentAnswer: string,
  correctAnswer: string,
  options: { mode?: AnswerComparisonMode } = {},
) {
  if (!studentAnswer.trim() || !correctAnswer.trim()) return false

  if (options.mode === 'unordered-set') {
    const studentValues = normalizeMultiAnswerForComparison(studentAnswer)
    const correctValues = normalizeMultiAnswerForComparison(correctAnswer)

    return (
      studentValues.length > 0 &&
      studentValues.length === correctValues.length &&
      studentValues.every((value, index) => value === correctValues[index])
    )
  }

  return (
    normalizeAnswerForComparison(studentAnswer) ===
    normalizeAnswerForComparison(correctAnswer)
  )
}

export function isAnswerCorrectAgainstAny(
  studentAnswer: string,
  acceptedAnswers: readonly string[],
  options: { mode?: AnswerComparisonMode } = {},
) {
  return acceptedAnswers.some((acceptedAnswer) =>
    isAnswerCorrect(studentAnswer, acceptedAnswer, options),
  )
}

export function convertReadingRawScoreToBand(
  rawScore: number,
  readingModule: ReadingModule,
) {
  if (!Number.isInteger(rawScore) || rawScore < 0 || rawScore > 40) {
    return null
  }

  return (
    readingBandThresholds[readingModule].find(
      ([minimumScore]) => rawScore >= minimumScore,
    )?.[1] ?? null
  )
}

export function convertListeningRawScoreToBand(rawScore: number) {
  if (!Number.isInteger(rawScore) || rawScore < 0 || rawScore > 40) {
    return null
  }

  return (
    listeningBandThresholds.find(
      ([minimumScore]) => rawScore >= minimumScore,
    )?.[1] ?? null
  )
}
