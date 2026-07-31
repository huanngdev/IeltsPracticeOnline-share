export type PracticeSkill = 'reading' | 'listening'
export type PracticeStatus = 'draft' | 'published' | 'archived' | 'needs_review'
export type PracticeDifficulty = 'easy' | 'medium' | 'hard'

export type PracticeSkillFilter = 'all' | PracticeSkill
export type PracticeStatusFilter = 'all' | PracticeStatus
export type PracticeDifficultyFilter = 'all' | PracticeDifficulty

export type ManagedPractice = {
  id: string
  title: string
  description: string
  skill: PracticeSkill
  readingModule: 'academic' | 'general_training'
  status: PracticeStatus
  difficulty: PracticeDifficulty
  isFree: boolean
  priceVnd: number
  timerSeconds: number | null
  publishedAt: number | null
  questions: number
  sections: number
  attempts: number
  updatedAt: number
  reviewCompleteness: number
  missingItems: string[]
}
