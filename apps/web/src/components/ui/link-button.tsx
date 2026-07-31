import type { ComponentProps } from 'react'
import type { VariantProps } from 'class-variance-authority'

import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type LinkTarget =
  | {
      href: string
      url?: never
    }
  | {
      href?: never
      url: string
    }

type LinkButtonProps = Omit<ComponentProps<'a'>, 'href'> &
  VariantProps<typeof buttonVariants> &
  LinkTarget

function LinkButton({
  className,
  variant = 'default',
  size = 'default',
  href,
  url,
  ...props
}: LinkButtonProps) {
  return (
    <a
      href={href ?? url}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
}

export { LinkButton }
