import type { PracticeSkill } from './types'

export const practiceTemplates = [
  {
    skill: 'reading',
    title: 'Academic Reading full practice',
    description:
      'Starts with 3 passages, 40 questions, answer keys, and review fields.',
  },
  {
    skill: 'listening',
    title: 'Listening four-part practice',
    description:
      'Starts with 4 parts, audio placeholders, transcript areas, and review fields.',
  },
] satisfies Array<{
  skill: PracticeSkill
  title: string
  description: string
}>
