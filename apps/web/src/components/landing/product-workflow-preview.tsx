import { motion, useReducedMotion } from 'framer-motion'
import {
  AudioLinesIcon,
  CheckIcon,
  Clock3Icon,
  FileTextIcon,
  LockKeyholeIcon,
  MoreHorizontalIcon,
  PlayIcon,
  UserRoundCheckIcon,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'

export function ProductWorkflowPreview() {
  const shouldReduceMotion = useReducedMotion()

  return (
    <motion.div
      initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.96, x: 24 }}
      animate={{ opacity: 1, scale: 1, x: 0 }}
      transition={{ duration: 0.8, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
      className="relative pb-12 sm:pr-8"
    >
      <div className="bg-primary/12 absolute -inset-8 -z-10 rounded-full blur-3xl" />
      <div className="bg-card overflow-hidden rounded-3xl border shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b px-5 py-4">
          <div>
            <p className="font-medium">Teacher workspace</p>
            <p className="text-muted-foreground text-xs">
              Manage practice · Listening
            </p>
          </div>
          <MoreHorizontalIcon className="text-muted-foreground size-5" />
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <Badge>Published</Badge>
                <Badge variant="outline">Listening</Badge>
              </div>
              <h2 className="font-heading text-xl font-medium">
                Cambridge Listening · Test 04
              </h2>
            </div>
            <div className="text-muted-foreground flex items-center gap-2 text-xs">
              <Clock3Icon className="size-4" /> 30 minutes
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="bg-muted/45 flex items-center gap-3 rounded-2xl border p-3">
              <span className="bg-background flex size-9 items-center justify-center rounded-xl border">
                <FileTextIcon className="text-primary size-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">Question paper</p>
                <p className="text-muted-foreground text-xs">40 questions</p>
              </div>
              <CheckIcon className="text-primary ml-auto size-4" />
            </div>
            <div className="bg-muted/45 flex items-center gap-3 rounded-2xl border p-3">
              <span className="bg-background flex size-9 items-center justify-center rounded-xl border">
                <AudioLinesIcon className="text-primary size-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">Exam audio</p>
                <p className="text-muted-foreground text-xs">Ready to play</p>
              </div>
              <CheckIcon className="text-primary ml-auto size-4" />
            </div>
          </div>

          <div className="rounded-2xl border p-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-full">
                  <PlayIcon className="size-4 fill-current" />
                </div>
                <div>
                  <p className="text-sm font-medium">Audio preview</p>
                  <p className="text-muted-foreground text-xs">
                    12:48 remaining
                  </p>
                </div>
              </div>
              <AudioLinesIcon className="text-muted-foreground size-5" />
            </div>
            <Progress value={38} className="mt-4" />
          </div>

          <div className="flex items-center justify-between gap-4 rounded-2xl border p-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-full">
                <UserRoundCheckIcon className="size-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">Student access</p>
                <p className="text-muted-foreground text-xs">
                  Enabled by teacher
                </p>
              </div>
            </div>
            <span
              aria-label="Practice access enabled"
              className="bg-primary flex h-6 w-10 shrink-0 items-center justify-end rounded-full p-1"
            >
              <span className="bg-primary-foreground size-4 rounded-full shadow-sm" />
            </span>
          </div>
        </div>
      </div>

      <motion.div
        animate={shouldReduceMotion ? undefined : { y: [0, -6, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        className="bg-foreground text-background border-foreground/10 absolute right-0 bottom-0 w-[15rem] rounded-2xl border p-4 shadow-xl sm:right-0"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <p className="text-sm font-medium">Student result</p>
          <LockKeyholeIcon className="size-4 opacity-60" />
        </div>
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-3xl font-medium">7.5</p>
            <p className="text-xs opacity-65">Estimated band</p>
          </div>
          <Badge variant="secondary">34 / 40</Badge>
        </div>
      </motion.div>
    </motion.div>
  )
}
