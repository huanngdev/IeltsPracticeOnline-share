import type { ManagedPractice } from '@/components/dashboard/manage-practices/types'
import type {
  StudentPractice,
  StudentPracticeAttemptStatus,
} from '@/components/dashboard/student-practices/types'
import { paths } from '@/routes/paths'

type PracticeCardBase = {
  id: string
  title: string
  description: string
  skill: 'reading' | 'listening'
  difficulty: 'easy' | 'medium' | 'hard'
  questions: number
  sections: number
  durationLabel: string
  footerLabel: string
}

type StudentPracticeCardModel = PracticeCardBase & {
  action: {
    kind: 'student'
    attemptStatus: StudentPracticeAttemptStatus
    latestAttemptId: string | null
  }
}

type ManagedPracticeCardModel = PracticeCardBase & {
  action: {
    kind: 'manage'
    href: string
    status: ManagedPractice['status']
  }
}

export type PracticeCardModel =
  StudentPracticeCardModel | ManagedPracticeCardModel

export function formatPracticeDuration(timerSeconds: number | null) {
  if (!timerSeconds) return 'Untimed'
  return `${Math.round(timerSeconds / 60)} min`
}

function toPracticeCardBase(
  practice: Pick<
    StudentPractice | ManagedPractice,
    | 'id'
    | 'title'
    | 'description'
    | 'skill'
    | 'difficulty'
    | 'questions'
    | 'sections'
    | 'timerSeconds'
  >,
): Omit<PracticeCardBase, 'footerLabel'> {
  return {
    id: practice.id,
    title: practice.title,
    description:
      practice.description || 'Build your IELTS skills with this practice.',
    skill: practice.skill,
    difficulty: practice.difficulty,
    questions: practice.questions,
    sections: practice.sections,
    durationLabel: formatPracticeDuration(practice.timerSeconds),
  }
}

export function toStudentPracticeCardModel(
  practice: StudentPractice,
): StudentPracticeCardModel {
  return {
    ...toPracticeCardBase(practice),
    footerLabel: practice.isFree ? 'Free' : 'Paid practice',
    action: {
      kind: 'student',
      attemptStatus: practice.attemptStatus,
      latestAttemptId: practice.latestAttemptId,
    },
  }
}

export function toManagedPracticeCardModel(
  practice: ManagedPractice,
): ManagedPracticeCardModel {
  return {
    ...toPracticeCardBase(practice),
    footerLabel: `${practice.attempts} attempts`,
    action: {
      kind: 'manage',
      href: paths.practiceDetail(practice.id),
      status: practice.status,
    },
  }
}
