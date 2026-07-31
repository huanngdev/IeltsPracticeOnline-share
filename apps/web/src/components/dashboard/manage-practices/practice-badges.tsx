import {
  ArchiveIcon,
  CheckCircle2Icon,
  FilePenLineIcon,
  SignalHighIcon,
  SignalLowIcon,
  SignalMediumIcon,
  TriangleAlertIcon,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'

import { difficultyLabels } from './practice-labels'
import type { PracticeDifficulty, PracticeStatus } from './types'

export function PracticeStatusBadge({ status }: { status: PracticeStatus }) {
  if (status === 'published') {
    return (
      <Badge variant="success">
        <CheckCircle2Icon data-icon="inline-start" />
        Published
      </Badge>
    )
  }

  if (status === 'needs_review') {
    return (
      <Badge variant="destructive">
        <TriangleAlertIcon data-icon="inline-start" />
        Needs review
      </Badge>
    )
  }

  if (status === 'archived') {
    return (
      <Badge variant="muted">
        <ArchiveIcon data-icon="inline-start" />
        Archived
      </Badge>
    )
  }

  return (
    <Badge variant="warning">
      <FilePenLineIcon data-icon="inline-start" />
      Draft
    </Badge>
  )
}

export function PracticeDifficultyBadge({
  difficulty,
}: {
  difficulty: PracticeDifficulty
}) {
  const Icon =
    difficulty === 'easy'
      ? SignalLowIcon
      : difficulty === 'medium'
        ? SignalMediumIcon
        : SignalHighIcon
  const variant =
    difficulty === 'easy'
      ? 'success'
      : difficulty === 'medium'
        ? 'warning'
        : 'destructive'

  return (
    <Badge variant={variant}>
      <Icon data-icon="inline-start" />
      {difficultyLabels[difficulty]}
    </Badge>
  )
}
