export type StudentPracticeAttemptStatus =
  'not_started' | 'in_progress' | 'completed'

export type ActivePracticeAttemptStatus =
  'in_progress' | 'submitted' | 'expired'

export type StudentPracticeAttempt = {
  id: string
  status: ActivePracticeAttemptStatus
  startedAt: number
  expiresAt: number | null
  submittedAt: number | null
  serverTime: number
  answers: Record<string, string>
}

export type StudentPracticeAnswer = {
  questionId: string
  response: string
}

export type StudentPractice = {
  id: string
  title: string
  description: string
  skill: 'reading' | 'listening'
  readingModule: 'academic' | 'general_training'
  difficulty: 'easy' | 'medium' | 'hard'
  isFree: boolean
  priceVnd: number
  timerSeconds: number | null
  questions: number
  sections: number
  attemptStatus: StudentPracticeAttemptStatus
  latestAttemptId: string | null
  rawScore: number | null
  bandScore: string | null
  lastAttemptAt: number | null
}

export type StudentPracticeQuestion = {
  id: string
  number: number
}

export type StudentPracticeQuestionGroup = {
  id: string
  title: string
  questionType: string
  interactionType: string
  startQuestionNumber: number
  endQuestionNumber: number
  questions: StudentPracticeQuestion[]
}

export type StudentPracticeSection = {
  id: string
  title: string
  questionGroups: StudentPracticeQuestionGroup[]
}

export type StudentPracticeAudioSource = {
  fileName: string
  fileUrl: string
  durationSeconds: number
}

type StudentPracticeWorkspaceBase = Pick<
  StudentPractice,
  'id' | 'title' | 'description' | 'difficulty' | 'timerSeconds'
> & {
  readingModule: 'academic' | 'general_training'
  pdfSource: {
    fileName: string
    fileUrl: string
  }
}

export type StudentPracticeWorkspace =
  | (StudentPracticeWorkspaceBase & {
      skill: 'reading'
      sections: StudentPracticeSection[]
    })
  | (StudentPracticeWorkspaceBase & {
      skill: 'listening'
      audioSource: StudentPracticeAudioSource
      sections: StudentPracticeSection[]
    })

export type StudentPracticeResult = {
  version: 2
  practice: {
    id: string
    title: string
    skill: 'reading' | 'listening'
    readingModule: 'academic' | 'general_training'
  }
  attempt: {
    id: string
    status: 'submitted' | 'expired'
    startedAt: number
    expiresAt: number | null
    submittedAt: number
    durationSeconds: number
  }
  summary: {
    correctAnswers: number
    totalQuestions: number
    rawScore: number
    maxScore: number
    percentage: number
    estimatedBand: number | null
    bandEligible: boolean
  }
  pdfSource: {
    fileName: string
    fileUrl: string
  } | null
  listeningReview?: {
    transcriptText: string
    audioSource: StudentPracticeAudioSource | null
  }
  sections: Array<{
    id: string
    title: string
    questions: Array<{
      id: string
      number: number
      prompt: string
      groupTitle: string
      questionType: string
      studentAnswer: string
      correctAnswer: string
      isCorrect: boolean
      pointsAwarded: number
      pointsPossible: number
      explanation: string | null
      evidenceQuote: string | null
    }>
  }>
}
