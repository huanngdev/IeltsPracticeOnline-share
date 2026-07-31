import { RefreshCwIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'

type RefreshButtonProps = Omit<
  React.ComponentProps<typeof Button>,
  'children'
> & {
  isPending?: boolean
  label?: string
  pendingLabel?: string
}

export function RefreshButton({
  isPending = false,
  label = 'Refresh',
  pendingLabel = 'Refreshing',
  disabled,
  type = 'button',
  variant = 'outline',
  size = 'icon',
  ...props
}: RefreshButtonProps) {
  return (
    <Button
      type={type}
      variant={variant}
      size={size}
      disabled={disabled || isPending}
      aria-label={isPending ? pendingLabel : label}
      {...props}
    >
      {isPending ? (
        <Spinner data-icon="inline-start" />
      ) : (
        <RefreshCwIcon data-icon="inline-start" />
      )}
    </Button>
  )
}
