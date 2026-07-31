import type {
  PracticeDifficulty,
  PracticeDifficultyFilter,
  PracticeSkill,
  PracticeSkillFilter,
  PracticeStatusFilter,
} from './types'

export const skillLabels: Record<PracticeSkill, string> = {
  reading: 'Reading',
  listening: 'Listening',
}

export const skillFilterLabels: Record<PracticeSkillFilter, string> = {
  all: 'All skills',
  reading: 'Reading',
  listening: 'Listening',
}

export const statusFilterLabels: Record<PracticeStatusFilter, string> = {
  all: 'All statuses',
  draft: 'Draft',
  published: 'Published',
  archived: 'Archived',
  needs_review: 'Needs review',
}

export const difficultyLabels: Record<PracticeDifficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
}

export const difficultyFilterLabels: Record<PracticeDifficultyFilter, string> =
  {
    all: 'All levels',
    easy: 'Easy',
    medium: 'Medium',
    hard: 'Hard',
  }
