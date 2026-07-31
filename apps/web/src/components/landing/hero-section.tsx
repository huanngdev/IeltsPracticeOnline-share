import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRightIcon, CheckCircle2Icon, PlayCircleIcon } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { paths } from '@/routes/paths'

import { heroMetrics } from './landing-data'
import { ProductWorkflowPreview } from './product-workflow-preview'

export function HeroSection() {
  const shouldReduceMotion = useReducedMotion()

  return (
    <section id="top" className="relative border-b">
      <div className="bg-muted/35 absolute inset-0 -z-20" />
      <div className="bg-primary/8 absolute top-0 left-1/2 -z-10 h-[38rem] w-[60rem] -translate-x-1/2 rounded-full blur-3xl" />
      <div className="mx-auto grid min-h-[calc(100svh-4rem)] w-full max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[0.94fr_1.06fr] lg:px-8 lg:py-24">
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col gap-8"
        >
          <div className="flex flex-col gap-5">
            <Badge
              variant="outline"
              className="bg-background/70 w-fit backdrop-blur"
            >
              Teacher-led IELTS practice, end to end
            </Badge>
            <h1 className="font-heading max-w-3xl text-5xl leading-[0.98] font-medium tracking-tight text-balance sm:text-6xl lg:text-7xl">
              Build the practice.{' '}
              <span className="text-primary">Control access.</span> See the
              result.
            </h1>
            <p className="text-muted-foreground max-w-xl text-lg leading-relaxed">
              One focused workspace for teachers to create Reading and Listening
              tests—and for students to take secure attempts, receive instant
              scores, and learn from every result.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              to={paths.signUp}
              className={cn(buttonVariants({ size: 'lg' }), 'h-11')}
            >
              Create your account
              <ArrowRightIcon data-icon="inline-end" />
            </Link>
            <a
              href="#platform"
              className={cn(
                buttonVariants({ variant: 'outline', size: 'lg' }),
                'bg-background/60 h-11 backdrop-blur',
              )}
            >
              <PlayCircleIcon data-icon="inline-start" />
              Explore the platform
            </a>
          </div>

          <div className="bg-border grid gap-px overflow-hidden rounded-2xl border sm:grid-cols-3">
            {heroMetrics.map((metric) => (
              <div key={metric.label} className="bg-background/85 p-4">
                <p className="font-medium">{metric.value}</p>
                <p className="text-muted-foreground mt-1 text-xs">
                  {metric.label}
                </p>
              </div>
            ))}
          </div>

          <p className="text-muted-foreground flex items-center gap-2 text-sm">
            <CheckCircle2Icon className="text-primary size-4" />
            Students begin with practice access turned off by default.
          </p>
        </motion.div>

        <ProductWorkflowPreview />
      </div>
    </section>
  )
}
