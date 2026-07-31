import { GraduationCapIcon } from '@/components/ui/graduation-cap'
import { cn } from '@/lib/utils'

type AppLogoProps = {
  className?: string
  markClassName?: string
  size?: 'sm' | 'md'
  showText?: boolean
}

export function AppLogo({
  className,
  markClassName,
  size = 'md',
  showText = true,
}: AppLogoProps) {
  return (
    <div
      className={cn(
        'font-heading text-foreground flex min-w-0 items-center justify-start gap-3 font-semibold',
        size === 'sm' ? 'text-base' : 'text-lg',
        className,
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          'bg-primary text-primary-foreground flex shrink-0 items-center justify-center rounded-2xl font-sans font-semibold',
          size === 'sm' ? 'size-9 text-sm' : 'size-10 text-base',
          markClassName,
        )}
      >
        <GraduationCapIcon size={size === 'sm' ? 20 : 22} />
      </div>
      {showText ? <span className="truncate">IELTS Practice</span> : null}
    </div>
  )
}
