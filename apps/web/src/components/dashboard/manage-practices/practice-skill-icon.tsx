import { BookOpenCheckIcon, HeadphonesIcon } from 'lucide-react'

import type { PracticeSkill } from './types'

export function PracticeSkillIcon({ skill }: { skill: PracticeSkill }) {
  return skill === 'reading' ? <BookOpenCheckIcon /> : <HeadphonesIcon />
}
