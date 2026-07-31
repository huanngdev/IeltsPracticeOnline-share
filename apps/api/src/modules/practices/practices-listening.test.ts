import { describe, expect, test } from 'bun:test'

import {
  assertListeningContentPublishable,
  type ListeningPublishContent,
} from './practices-listening'

function content(): ListeningPublishContent {
  return {
    audioSource: { fileUrl: 'https://ufs.sh/listening.mp3' },
    sections: Array.from({ length: 4 }, (_, sectionIndex) => ({
      questionGroups: [
        {
          questions: Array.from({ length: 10 }, (_, questionIndex) => ({
            answer: `answer ${sectionIndex * 10 + questionIndex + 1}`,
          })),
        },
      ],
    })),
  }
}

describe('Listening publishing validation', () => {
  test('accepts four complete ten-question parts', () => {
    expect(() =>
      assertListeningContentPublishable(content(), Array(40).fill(1)),
    ).not.toThrow()
  })

  test('requires the full-test audio', () => {
    const input = content()
    input.audioSource = null

    expect(() =>
      assertListeningContentPublishable(input, Array(40).fill(1)),
    ).toThrow('Add the Listening audio file before publishing')
  })

  test('requires exactly 40 complete one-point answers', () => {
    const missingAnswer = content()
    missingAnswer.sections[0]!.questionGroups[0]!.questions[0]!.answer = ''
    expect(() =>
      assertListeningContentPublishable(missingAnswer, Array(40).fill(1)),
    ).toThrow('Complete every answer key before publishing')

    expect(() =>
      assertListeningContentPublishable(content(), [2, ...Array(39).fill(1)]),
    ).toThrow('Listening questions must be worth one point each')
  })
})
