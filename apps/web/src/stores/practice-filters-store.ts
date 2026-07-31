import { create } from 'zustand'

import type {
  PracticeDifficultyFilter,
  PracticeSkillFilter,
  PracticeStatusFilter,
} from '@/components/dashboard/manage-practices/types'

export type PracticeFilters = {
  query: string
  skill: PracticeSkillFilter
  status: PracticeStatusFilter
  difficulty: PracticeDifficultyFilter
}

type PracticeFiltersState = PracticeFilters & {
  replace: (filters: PracticeFilters) => void
  setQuery: (query: string) => void
  setSkill: (skill: PracticeSkillFilter) => void
  setStatus: (status: PracticeStatusFilter) => void
  setDifficulty: (difficulty: PracticeDifficultyFilter) => void
}

const initialFilters: PracticeFilters = {
  query: '',
  skill: 'all',
  status: 'all',
  difficulty: 'all',
}

export const usePracticeFiltersStore = create<PracticeFiltersState>((set) => ({
  ...initialFilters,
  replace: (filters) => set(filters),
  setQuery: (query) => set({ query }),
  setSkill: (skill) => set({ skill }),
  setStatus: (status) => set({ status }),
  setDifficulty: (difficulty) => set({ difficulty }),
}))
