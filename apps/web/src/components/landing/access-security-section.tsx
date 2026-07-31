import { ArrowUpRightIcon, ShieldCheckIcon } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { paths } from '@/routes/paths'

import { AnimatedSection } from './animated-section'
import { securitySignals } from './landing-data'

export function AccessSecuritySection() {
  return (
    <section
      id="security"
      className="bg-primary text-primary-foreground scroll-mt-20"
    >
      <AnimatedSection className="py-24">
        <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:items-end">
          <div>
            <Badge variant="secondary" className="mb-5">
              <ShieldCheckIcon data-icon="inline-start" />
              Access by design
            </Badge>
            <h2 className="font-heading text-4xl font-medium tracking-tight text-balance sm:text-5xl">
              A hidden button is not a security boundary.
            </h2>
            <p className="text-primary-foreground/70 mt-5 max-w-xl leading-relaxed">
              Student practice access is denied by default and enforced through
              authenticated routes and server APIs. Teachers decide when each
              learner is ready to enter the practice library.
            </p>
          </div>

          <div className="grid gap-3">
            {securitySignals.map((signal, index) => (
              <div
                key={signal.title}
                className="border-primary-foreground/15 bg-primary-foreground/8 grid gap-4 rounded-2xl border p-5 sm:grid-cols-[auto_1fr]"
              >
                <div className="bg-primary-foreground text-primary flex size-10 items-center justify-center rounded-xl">
                  <signal.icon className="size-5" />
                </div>
                <div>
                  <div className="flex items-center gap-3">
                    <span className="text-primary-foreground/45 font-mono text-xs">
                      0{index + 1}
                    </span>
                    <h3 className="font-medium">{signal.title}</h3>
                  </div>
                  <p className="text-primary-foreground/65 mt-2 text-sm leading-relaxed">
                    {signal.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="border-primary-foreground/15 mt-14 flex flex-col gap-6 border-t pt-10 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-heading text-2xl font-medium">
              Ready to connect teaching with practice?
            </p>
            <p className="text-primary-foreground/65 mt-1 text-sm">
              Create an account and enter the workspace for your role.
            </p>
          </div>
          <Link
            to={paths.signUp}
            className={cn(
              buttonVariants({ variant: 'secondary', size: 'lg' }),
              'shrink-0',
            )}
          >
            Get started
            <ArrowUpRightIcon data-icon="inline-end" />
          </Link>
        </div>
      </AnimatedSection>
    </section>
  )
}
