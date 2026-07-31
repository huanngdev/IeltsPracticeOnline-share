import { motion, useReducedMotion } from 'framer-motion'

import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { cn } from '@/lib/utils'

import { AnimatedSection } from './animated-section'
import { platformFeatures } from './landing-data'

export function FeaturesSection() {
  const shouldReduceMotion = useReducedMotion()

  return (
    <AnimatedSection id="platform" className="relative py-24">
      <div className="mb-12 grid gap-5 lg:grid-cols-[0.75fr_1fr] lg:items-end">
        <div>
          <p className="text-primary mb-3 text-sm font-medium">
            The complete practice engine
          </p>
          <h2 className="font-heading text-4xl leading-tight font-medium tracking-tight text-balance sm:text-5xl">
            From source files to useful feedback.
          </h2>
        </div>
        <p className="text-muted-foreground max-w-2xl text-base leading-relaxed lg:justify-self-end">
          The platform keeps content preparation, student delivery, and result
          review in one connected workflow—without making teachers rebuild the
          same practice in separate tools.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {platformFeatures.map((feature, index) => (
          <motion.div
            key={feature.title}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.5, delay: index * 0.06 }}
            className={feature.className}
          >
            <Card
              className={cn(
                'group hover:border-primary/35 h-full overflow-hidden transition-colors',
                index === 0 && 'bg-primary text-primary-foreground',
              )}
            >
              <CardHeader className="h-full justify-between gap-10">
                <div
                  className={cn(
                    'bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl',
                    index === 0 &&
                      'bg-primary-foreground/12 text-primary-foreground',
                  )}
                >
                  <feature.icon />
                </div>
                <div>
                  <CardTitle className="text-xl">{feature.title}</CardTitle>
                  <CardDescription
                    className={cn(
                      'mt-2 max-w-xl leading-relaxed',
                      index === 0 && 'text-primary-foreground/70',
                    )}
                  >
                    {feature.description}
                  </CardDescription>
                </div>
              </CardHeader>
            </Card>
          </motion.div>
        ))}
      </div>
    </AnimatedSection>
  )
}
