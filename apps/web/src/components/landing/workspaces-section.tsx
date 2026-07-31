import {
  ArrowRightIcon,
  CheckIcon,
  GraduationCapIcon,
  UsersIcon,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { paths } from '@/routes/paths'

import { AnimatedSection } from './animated-section'
import { studentCapabilities, teacherCapabilities } from './landing-data'

const workspaces = [
  {
    id: 'teachers',
    eyebrow: 'For teachers',
    title: 'A control room for every practice.',
    description:
      'Prepare material, choose exactly what is published, manage student access, and follow performance without leaving the dashboard.',
    icon: GraduationCapIcon,
    items: teacherCapabilities,
    badge: 'Create · Publish · Analyse',
  },
  {
    id: 'student-workspace',
    eyebrow: 'For students',
    title: 'A test space that stays out of the way.',
    description:
      'Focus on the questions, submit with confidence, then return to detailed results and listening review when the attempt is complete.',
    icon: UsersIcon,
    items: studentCapabilities,
    badge: 'Take · Submit · Review',
  },
]

export function WorkspacesSection() {
  return (
    <section className="bg-muted/35 border-y">
      <AnimatedSection className="py-24">
        <div className="mb-12 max-w-3xl">
          <p className="text-primary mb-3 text-sm font-medium">
            Two roles, one learning loop
          </p>
          <h2 className="font-heading text-4xl font-medium tracking-tight text-balance sm:text-5xl">
            Each person sees the workspace they need.
          </h2>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          {workspaces.map((workspace, index) => (
            <Card
              key={workspace.id}
              id={workspace.id}
              className={cn(
                'scroll-mt-24 overflow-hidden p-0',
                index === 1 && 'bg-foreground text-background',
              )}
            >
              <div className="flex h-full flex-col p-6 sm:p-8">
                <div className="mb-10 flex items-start justify-between gap-4">
                  <span
                    className={cn(
                      'bg-primary/10 text-primary flex size-12 items-center justify-center rounded-2xl',
                      index === 1 && 'bg-background/10 text-background',
                    )}
                  >
                    <workspace.icon />
                  </span>
                  <Badge variant={index === 1 ? 'secondary' : 'outline'}>
                    {workspace.badge}
                  </Badge>
                </div>

                <p
                  className={cn(
                    'text-primary text-sm font-medium',
                    index === 1 && 'text-background/60',
                  )}
                >
                  {workspace.eyebrow}
                </p>
                <h3 className="font-heading mt-2 text-3xl font-medium tracking-tight">
                  {workspace.title}
                </h3>
                <p
                  className={cn(
                    'text-muted-foreground mt-4 leading-relaxed',
                    index === 1 && 'text-background/65',
                  )}
                >
                  {workspace.description}
                </p>

                <ul className="mt-8 grid gap-3">
                  {workspace.items.map((item) => (
                    <li
                      key={item.label}
                      className={cn(
                        'bg-background flex items-center gap-3 rounded-xl border p-3 text-sm',
                        index === 1 && 'border-background/10 bg-background/6',
                      )}
                    >
                      <item.icon className="text-primary size-4 shrink-0" />
                      <span>{item.label}</span>
                      <CheckIcon className="ml-auto size-4 opacity-45" />
                    </li>
                  ))}
                </ul>
              </div>
            </Card>
          ))}
        </div>

        <div className="mt-8 flex justify-center">
          <Link
            to={paths.signUp}
            className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}
          >
            Join the workspace
            <ArrowRightIcon data-icon="inline-end" />
          </Link>
        </div>
      </AnimatedSection>
    </section>
  )
}
