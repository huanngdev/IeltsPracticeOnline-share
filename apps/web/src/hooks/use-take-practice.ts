import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useBlocker, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { signOut } from '@/components/auth/auth-actions'
import {
  saveStudentPracticeAnswers,
  startStudentPracticeAttempt,
  submitStudentPracticeAttempt,
  submitStudentPracticeAttemptOnPageHide,
} from '@/components/dashboard/student-practices/student-practices-actions'
import type {
  StudentPracticeAnswer,
  StudentPracticeAttempt,
} from '@/components/dashboard/student-practices/types'
import { getApiErrorMessage } from '@/lib/api-error'
import {
  studentPracticeQueryKeys,
  useStudentPracticeQuery,
} from '@/hooks/use-student-practices'
import { paths } from '@/routes/paths'
import { useAuthStore } from '@/stores/auth-store'
import { usePracticeAttemptStore } from '@/stores/practice-attempt-store'

function countQuestions(
  sections: NonNullable<
    ReturnType<typeof useStudentPracticeQuery>['data']
  >['sections'],
) {
  return sections.reduce(
    (sectionTotal, section) =>
      sectionTotal +
      section.questionGroups.reduce(
        (groupTotal, group) => groupTotal + group.questions.length,
        0,
      ),
    0,
  )
}

function toAnswerList(answers: Record<string, string>) {
  return Object.entries(answers).map(([questionId, response]) => ({
    questionId,
    response,
  }))
}

export function useTakePractice(practiceId: string) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const setUser = useAuthStore((state) => state.setUser)
  const signOutRequested = usePracticeAttemptStore(
    (state) => state.signOutRequested,
  )
  const setActiveAttemptId = usePracticeAttemptStore(
    (state) => state.setActiveAttemptId,
  )
  const cancelPracticeSignOut = usePracticeAttemptStore(
    (state) => state.cancelSignOut,
  )
  const practiceQuery = useStudentPracticeQuery(practiceId)
  const practice = practiceQuery.data
  const pageHideStorageKey = `practice-attempt-pagehide:${practiceId}`
  const [selectedSectionId, setSelectedSectionId] = useState('')
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [answerRevision, setAnswerRevision] = useState(0)
  const [loadedAttempt, setLoadedAttempt] = useState<{
    practiceId: string
    attempt: StudentPracticeAttempt
  } | null>(null)
  const [serverOffsetMs, setServerOffsetMs] = useState(0)
  const [clockNowMs, setClockNowMs] = useState(() => Date.now())
  const [isSubmitDialogOpen, setIsSubmitDialogOpen] = useState(false)
  const [isCompletingExit, setIsCompletingExit] = useState(false)
  const [hasPendingAnswers, setHasPendingAnswers] = useState(false)
  const [approvedListeningPracticeId, setApprovedListeningPracticeId] =
    useState<string | null>(null)
  const answersRef = useRef<Record<string, string>>({})
  const attemptRef = useRef<StudentPracticeAttempt | null>(null)
  const pendingAnswersRef = useRef(new Map<string, string>())
  const startRequestedForRef = useRef<string | null>(null)
  const autoSubmitAttemptRef = useRef<string | null>(null)
  const submissionPromiseRef = useRef<Promise<StudentPracticeAttempt> | null>(
    null,
  )
  const attempt =
    loadedAttempt?.practiceId === practiceId ? loadedAttempt.attempt : null

  const startAttemptMutation = useMutation({
    mutationFn: startStudentPracticeAttempt,
  })
  const saveAnswersMutation = useMutation({
    mutationFn: ({
      attemptId,
      changedAnswers,
    }: {
      attemptId: string
      changedAnswers: StudentPracticeAnswer[]
    }) => saveStudentPracticeAnswers(attemptId, changedAnswers),
  })
  const submitAttemptMutation = useMutation({
    mutationFn: ({
      attemptId,
      finalAnswers,
    }: {
      attemptId: string
      finalAnswers: StudentPracticeAnswer[]
    }) => submitStudentPracticeAttempt(attemptId, finalAnswers),
  })
  const isAttemptActive = attempt?.status === 'in_progress'
  const shouldBlockNavigation = useCallback(
    () => attemptRef.current?.status === 'in_progress',
    [],
  )
  const navigationBlocker = useBlocker(shouldBlockNavigation)

  useEffect(() => {
    setActiveAttemptId(isAttemptActive && attempt ? attempt.id : null)

    return () => setActiveAttemptId(null)
  }, [attempt, isAttemptActive, setActiveAttemptId])

  useEffect(() => {
    if (!practice || startRequestedForRef.current === practiceId) return
    if (
      practice.skill === 'listening' &&
      approvedListeningPracticeId !== practiceId
    ) {
      return
    }

    if (window.sessionStorage.getItem(pageHideStorageKey)) {
      window.sessionStorage.removeItem(pageHideStorageKey)
      navigate(paths.practices, { replace: true })
      return
    }

    startRequestedForRef.current = practiceId
    attemptRef.current = null
    answersRef.current = {}
    pendingAnswersRef.current.clear()

    const requestStartedAt = Date.now()
    void startAttemptMutation
      .mutateAsync(practiceId)
      .then((startedAttempt) => {
        if (startRequestedForRef.current !== practiceId) return

        attemptRef.current = startedAttempt
        answersRef.current = startedAttempt.answers
        setLoadedAttempt({ practiceId, attempt: startedAttempt })
        setAnswers(startedAttempt.answers)
        setHasPendingAnswers(false)
        setServerOffsetMs(
          startedAttempt.serverTime - (requestStartedAt + Date.now()) / 2,
        )
        setClockNowMs(Date.now())
      })
      .catch((error: unknown) => {
        if (startRequestedForRef.current !== practiceId) return
        toast.error(getApiErrorMessage(error), {
          id: 'practice-attempt-start-error',
        })
      })
  }, [
    approvedListeningPracticeId,
    navigate,
    pageHideStorageKey,
    practice,
    practiceId,
    startAttemptMutation,
  ])

  useEffect(() => {
    if (!isAttemptActive) return

    const refreshClock = () => setClockNowMs(Date.now())
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') refreshClock()
    }

    refreshClock()
    const intervalId = window.setInterval(refreshClock, 1000)
    window.addEventListener('focus', refreshClock)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      window.clearInterval(intervalId)
      window.removeEventListener('focus', refreshClock)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [isAttemptActive])

  const flushAnswers = useCallback(async () => {
    const currentAttempt = attemptRef.current
    if (
      currentAttempt?.status !== 'in_progress' ||
      pendingAnswersRef.current.size === 0
    ) {
      return
    }

    const changedAnswers = Array.from(
      pendingAnswersRef.current,
      ([questionId, response]) => ({ questionId, response }),
    )
    pendingAnswersRef.current.clear()
    setHasPendingAnswers(false)

    try {
      await saveAnswersMutation.mutateAsync({
        attemptId: currentAttempt.id,
        changedAnswers,
      })
    } catch (error) {
      for (const answer of changedAnswers) {
        if (!pendingAnswersRef.current.has(answer.questionId)) {
          pendingAnswersRef.current.set(answer.questionId, answer.response)
        }
      }
      setHasPendingAnswers(true)
      throw error
    }
  }, [saveAnswersMutation])

  useEffect(() => {
    if (!isAttemptActive || answerRevision === 0) return

    const timeoutId = window.setTimeout(() => {
      void flushAnswers().catch((error: unknown) => {
        toast.error(getApiErrorMessage(error), {
          id: 'practice-answers-save-error',
        })
      })
    }, 600)

    return () => window.clearTimeout(timeoutId)
  }, [answerRevision, flushAnswers, isAttemptActive])

  const finalizeAttempt = useCallback(async () => {
    const currentAttempt = attemptRef.current
    if (!currentAttempt) throw new Error('Practice attempt is not ready')
    if (currentAttempt.status !== 'in_progress') return currentAttempt
    if (submissionPromiseRef.current) return submissionPromiseRef.current

    const submissionPromise = submitAttemptMutation
      .mutateAsync({
        attemptId: currentAttempt.id,
        finalAnswers: toAnswerList(answersRef.current),
      })
      .then(async (submittedAttempt) => {
        attemptRef.current = submittedAttempt
        pendingAnswersRef.current.clear()
        setHasPendingAnswers(false)
        setLoadedAttempt({ practiceId, attempt: submittedAttempt })
        await queryClient.invalidateQueries({
          queryKey: studentPracticeQueryKeys.all,
        })
        return submittedAttempt
      })

    submissionPromiseRef.current = submissionPromise

    try {
      return await submissionPromise
    } finally {
      submissionPromiseRef.current = null
    }
  }, [practiceId, queryClient, submitAttemptMutation])

  const adjustedNowMs = clockNowMs + serverOffsetMs
  const isTimed = attempt?.expiresAt !== null
  const clockSeconds = attempt
    ? attempt.expiresAt
      ? Math.max(0, Math.ceil((attempt.expiresAt - adjustedNowMs) / 1000))
      : Math.max(0, Math.floor((adjustedNowMs - attempt.startedAt) / 1000))
    : 0

  useEffect(() => {
    if (
      !isAttemptActive ||
      !isTimed ||
      clockSeconds > 0 ||
      autoSubmitAttemptRef.current === attempt?.id
    ) {
      return
    }

    autoSubmitAttemptRef.current = attempt.id
    void finalizeAttempt()
      .then((submittedAttempt) => {
        toast.info('Time is up. Your current answers were submitted.')
        navigate(paths.practiceResult(submittedAttempt.id), { replace: true })
      })
      .catch((error: unknown) => {
        autoSubmitAttemptRef.current = null
        toast.error(getApiErrorMessage(error), {
          id: 'practice-timeout-submit-error',
        })
      })
  }, [
    attempt?.id,
    clockNowMs,
    clockSeconds,
    finalizeAttempt,
    isAttemptActive,
    isTimed,
    navigate,
  ])

  useEffect(() => {
    if (!isAttemptActive || !attempt) return

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    const handlePageHide = () => {
      window.sessionStorage.setItem(pageHideStorageKey, attempt.id)
      submitStudentPracticeAttemptOnPageHide(
        attempt.id,
        toAnswerList(answersRef.current),
      )
    }
    const handlePageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return

      window.sessionStorage.removeItem(pageHideStorageKey)
      navigate(paths.practices, { replace: true })
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    window.addEventListener('pagehide', handlePageHide)
    window.addEventListener('pageshow', handlePageShow)
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
      window.removeEventListener('pagehide', handlePageHide)
      window.removeEventListener('pageshow', handlePageShow)
    }
  }, [attempt, isAttemptActive, navigate, pageHideStorageKey])

  const activeSection =
    practice?.sections.find((section) => section.id === selectedSectionId) ??
    practice?.sections[0]
  const questionCount = useMemo(
    () => countQuestions(practice?.sections ?? []),
    [practice?.sections],
  )
  const answeredCount = Object.values(answers).filter(
    (answer) => answer.trim().length > 0,
  ).length

  function updateAnswer(questionId: string, answer: string) {
    if (!isAttemptActive) return

    answersRef.current = { ...answersRef.current, [questionId]: answer }
    pendingAnswersRef.current.set(questionId, answer)
    setHasPendingAnswers(true)
    setAnswers(answersRef.current)
    setAnswerRevision((revision) => revision + 1)
  }

  async function submitExplicitly() {
    try {
      const submittedAttempt = await finalizeAttempt()
      setIsSubmitDialogOpen(false)
      toast.success('Practice submitted')
      navigate(paths.practiceResult(submittedAttempt.id), { replace: true })
    } catch (error) {
      toast.error(getApiErrorMessage(error), {
        id: 'practice-submit-error',
      })
    }
  }

  function saveAnswersOnBlur() {
    void flushAnswers().catch((error: unknown) => {
      toast.error(getApiErrorMessage(error), {
        id: 'practice-answers-save-error',
      })
    })
  }

  async function submitAndLeave() {
    setIsCompletingExit(true)
    try {
      await finalizeAttempt()
      toast.success('Your current answers were submitted')

      if (signOutRequested) {
        await signOut()
        setUser(null)
        cancelPracticeSignOut()
        navigate(paths.signIn, { replace: true })
      } else if (navigationBlocker.state === 'blocked') {
        navigationBlocker.proceed()
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error), {
        id: 'practice-leave-submit-error',
      })
    } finally {
      setIsCompletingExit(false)
    }
  }

  function cancelLeave() {
    cancelPracticeSignOut()
    if (navigationBlocker.state === 'blocked') navigationBlocker.reset()
  }

  function approveListeningPracticeStart() {
    if (practice?.skill !== 'listening') return
    setApprovedListeningPracticeId(practiceId)
  }

  return {
    practice,
    practiceQuery,
    attempt,
    attemptStartError: startAttemptMutation.error,
    requiresSoundCheck:
      practice?.skill === 'listening' &&
      approvedListeningPracticeId !== practiceId,
    isInitializingAttempt:
      Boolean(practice) && !attempt && startAttemptMutation.isPending,
    activeSection,
    selectedSectionId: activeSection?.id ?? '',
    setSelectedSectionId,
    answers,
    updateAnswer,
    saveAnswersOnBlur,
    clockSeconds,
    isTimed,
    isAttemptActive,
    isSaving: saveAnswersMutation.isPending,
    hasPendingAnswers,
    isSubmitting: submitAttemptMutation.isPending,
    questionCount,
    answeredCount,
    isSubmitDialogOpen,
    setIsSubmitDialogOpen,
    submitExplicitly,
    navigationBlocker,
    isLeaveDialogOpen:
      signOutRequested || navigationBlocker.state === 'blocked',
    isCompletingExit,
    submitAndLeave,
    cancelLeave,
    approveListeningPracticeStart,
  }
}

export type TakePracticeController = ReturnType<typeof useTakePractice>
