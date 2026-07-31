import {
  CheckCircle2Icon,
  Clock3Icon,
  FileCheck2Icon,
  PlayCircleIcon,
} from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'

import {
  PracticeDifficultyBadge,
  PracticeStatusBadge,
} from '@/components/dashboard/manage-practices/practice-badges'
import { skillLabels } from '@/components/dashboard/manage-practices/practice-labels'
import { PracticeSkillIcon } from '@/components/dashboard/manage-practices/practice-skill-icon'
import type { PracticeCardModel } from '@/components/dashboard/practice-card-model'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { usePracticeCard } from '@/hooks/use-practice-card'

type StudentAttemptStatus = Extract<
  PracticeCardModel['action'],
  { kind: 'student' }
>['attemptStatus']

const statusLabels: Record<StudentAttemptStatus, string> = {
  not_started: 'Not started',
  in_progress: 'In progress',
  completed: 'Completed',
}

function AttemptStatusBadge({ status }: { status: StudentAttemptStatus }) {
  const Icon =
    status === 'completed'
      ? CheckCircle2Icon
      : status === 'in_progress'
        ? Clock3Icon
        : PlayCircleIcon
  const variant =
    status === 'completed'
      ? 'success'
      : status === 'in_progress'
        ? 'info'
        : 'muted'

  return (
    <Badge variant={variant}>
      <Icon data-icon="inline-start" />
      {statusLabels[status]}
    </Badge>
  )
}

export function PracticeCard({ model }: { model: PracticeCardModel }) {
  const controller = usePracticeCard(model)
  const prefersReducedMotion = useReducedMotion()
  const action = model.action
  const card = (
    <motion.div
      className="h-full"
      whileHover={prefersReducedMotion ? undefined : { y: -4 }}
      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
    >
      <Card
        className="hover:border-primary/40 h-full rounded-xl transition-[border-color,box-shadow] hover:shadow-md"
        size="sm"
      >
        <CardHeader className="gap-3">
          <div className="flex items-start justify-between gap-3">
            <div className="bg-muted text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-xl [&_svg]:size-4">
              <PracticeSkillIcon skill={model.skill} />
            </div>
            <div className="flex shrink-0 flex-wrap justify-end gap-2">
              <PracticeDifficultyBadge difficulty={model.difficulty} />
              {action.kind === 'student' ? (
                <AttemptStatusBadge status={action.attemptStatus} />
              ) : (
                <PracticeStatusBadge status={action.status} />
              )}
            </div>
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <CardTitle className="line-clamp-2">{model.title}</CardTitle>
            <p className="text-muted-foreground line-clamp-2 text-sm">
              {model.description}
            </p>
          </div>
        </CardHeader>
        <CardContent className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span>{skillLabels[model.skill]}</span>
          <span>{model.questions} questions</span>
          <span>{model.durationLabel}</span>
        </CardContent>
        <CardFooter className="text-muted-foreground flex items-center justify-between gap-3 border-t text-sm">
          <span>{model.sections} sections</span>
          <span>{model.footerLabel}</span>
        </CardFooter>
      </Card>
    </motion.div>
  )

  if (action.kind === 'manage') {
    return (
      <Link
        to={action.href}
        className="focus-visible:ring-ring/50 block h-full rounded-xl outline-none focus-visible:ring-[3px]"
        aria-label={`Open ${model.title}`}
      >
        {card}
      </Link>
    )
  }

  return (
    <AlertDialog
      open={controller.isDialogOpen}
      onOpenChange={controller.setDialogOpen}
    >
      <AlertDialogTrigger
        render={
          <button
            type="button"
            className="focus-visible:ring-ring/50 h-full w-full rounded-xl text-left outline-none focus-visible:ring-[3px]"
            aria-label={`Open ${model.title}`}
          />
        }
      >
        {card}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia>
            <FileCheck2Icon />
          </AlertDialogMedia>
          <AlertDialogTitle>Ready to take this practice?</AlertDialogTitle>
          <AlertDialogDescription>
            You are about to open “{model.title}”. Prepare a quiet space and
            keep this page open{' '}
            {model.durationLabel !== 'Untimed'
              ? `while the ${model.durationLabel.toLowerCase()} timer is running.`
              : 'while your elapsed time is being tracked.'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Not now</AlertDialogCancel>
          <AlertDialogAction onClick={controller.startPractice}>
            {controller.actionLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export function PracticeCardSkeleton() {
  return (
    <Card className="h-full rounded-xl" size="sm">
      <CardHeader className="gap-3">
        <div className="flex items-start justify-between gap-3">
          <Skeleton className="size-9 rounded-xl" />
          <div className="flex gap-2">
            <Skeleton className="h-5 w-16 rounded-2xl" />
            <Skeleton className="h-5 w-20 rounded-2xl" />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Skeleton className="h-5 w-4/5" />
          <Skeleton className="h-4 w-full" />
        </div>
      </CardHeader>
      <CardContent className="flex gap-3">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-4 w-12" />
      </CardContent>
      <CardFooter className="flex justify-between border-t">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-4 w-20" />
      </CardFooter>
    </Card>
  )
}
