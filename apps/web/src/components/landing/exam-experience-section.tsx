import { Badge } from '@/components/ui/badge'

import { AnimatedSection } from './animated-section'
import { examSteps } from './landing-data'

export function ExamExperienceSection() {
  return (
    <AnimatedSection id="students" className="scroll-mt-24 py-24">
      <div className="grid gap-10 lg:grid-cols-[0.72fr_1.28fr] lg:items-start">
        <div className="lg:sticky lg:top-24">
          <Badge variant="outline">Listening exam experience</Badge>
          <h2 className="font-heading mt-5 text-4xl font-medium tracking-tight text-balance sm:text-5xl">
            Familiar in review. Strict when it matters.
          </h2>
          <p className="text-muted-foreground mt-5 max-w-xl leading-relaxed">
            Teachers get a complete audio player for preparation. Students get a
            deliberate exam flow that checks sound first and limits playback
            controls until the attempt is submitted.
          </p>
        </div>

        <ol className="relative grid gap-4 sm:grid-cols-2">
          {examSteps.map((step) => (
            <li
              key={step.number}
              className="group bg-card min-h-56 rounded-2xl border p-6 transition-transform duration-300 hover:-translate-y-1"
            >
              <div className="mb-10 flex items-center justify-between gap-4">
                <span className="text-muted-foreground font-mono text-xs">
                  STEP {step.number}
                </span>
                <span className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-xl">
                  <step.icon className="size-5" />
                </span>
              </div>
              <h3 className="font-heading text-xl font-medium">{step.title}</h3>
              <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                {step.description}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </AnimatedSection>
  )
}
