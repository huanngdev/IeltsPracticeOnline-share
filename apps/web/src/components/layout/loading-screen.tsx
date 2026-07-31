import { Spinner } from '@/components/ui/spinner'

type LoadingScreenProps = {
  message?: string
}

export function LoadingScreen({
  message = 'Loading your workspace...',
}: LoadingScreenProps) {
  return (
    <main className="bg-background text-foreground grid min-h-svh place-items-center px-4">
      <div className="flex flex-col items-center gap-3 text-center">
        <Spinner className="text-primary size-6" />
        <p className="text-muted-foreground text-sm">{message}</p>
      </div>
    </main>
  )
}
