import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import type { PracticeCardModel } from '@/components/dashboard/practice-card-model'
import { paths } from '@/routes/paths'

export function usePracticeCard(model: PracticeCardModel) {
  const navigate = useNavigate()
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const studentAction =
    model.action.kind === 'student' ? model.action : undefined
  const actionLabel =
    studentAction?.attemptStatus === 'in_progress'
      ? 'Continue practice'
      : studentAction?.attemptStatus === 'completed'
        ? 'View result'
        : 'Start practice'

  function setDialogOpen(open: boolean) {
    if (
      open &&
      studentAction?.attemptStatus === 'completed' &&
      studentAction.latestAttemptId
    ) {
      navigate(paths.practiceResult(studentAction.latestAttemptId))
      return
    }
    setIsDialogOpen(open)
  }

  function startPractice() {
    navigate(paths.takePractice(model.id))
  }

  return {
    actionLabel,
    isDialogOpen,
    setDialogOpen,
    startPractice,
  }
}
