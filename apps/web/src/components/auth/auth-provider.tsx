import { useEffect, useRef, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { RefreshCwIcon, TriangleAlertIcon } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { getCurrentUser } from '@/components/auth/auth-actions'
import { loginToastStorageKey } from '@/components/auth/auth-constants'
import { LoadingScreen } from '@/components/layout/loading-screen'
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { paths } from '@/routes/paths'
import { useAuthStore } from '@/stores/auth-store'

type AuthProviderProps = {
  children: ReactNode
  requireAuth?: boolean
  allowedRoles?: Array<'student' | 'teacher' | 'admin'>
}

export function AuthProvider({
  children,
  requireAuth = false,
  allowedRoles,
}: AuthProviderProps) {
  const setUser = useAuthStore((state) => state.setUser)
  const location = useLocation()
  const navigate = useNavigate()
  const redirectingRef = useRef(false)
  const {
    data: user = null,
    isError,
    isPending,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: ['auth', 'current-user'],
    queryFn: getCurrentUser,
    retry: 2,
  })

  useEffect(() => {
    if (isPending || isError) return

    setUser(user)

    if (user && window.sessionStorage.getItem(loginToastStorageKey) === '1') {
      window.sessionStorage.removeItem(loginToastStorageKey)
      toast.success('Signed in successfully.')
    }

    if (!user && requireAuth && !redirectingRef.current) {
      redirectingRef.current = true
      const redirectTo = `${location.pathname}${location.search}`
      const searchParams = new URLSearchParams({
        error: 'auth_required',
        redirectTo,
      })

      void navigate(`${paths.signIn}?${searchParams}`, { replace: true })
    }

    if (
      user &&
      allowedRoles &&
      !allowedRoles.includes(user.role) &&
      !redirectingRef.current
    ) {
      redirectingRef.current = true
      toast.error('Teacher access is required for that page.')
      void navigate(`${paths.dashboard}?error=teacher_required`, {
        replace: true,
      })
    }
  }, [
    allowedRoles,
    isError,
    isPending,
    location.pathname,
    location.search,
    navigate,
    requireAuth,
    setUser,
    user,
  ])

  if (isPending) {
    return <LoadingScreen message="Checking your session..." />
  }

  if (isError) {
    return (
      <main className="bg-background text-foreground grid min-h-svh place-items-center px-4">
        <Alert className="max-w-md">
          <TriangleAlertIcon />
          <AlertTitle>We couldn’t verify your session</AlertTitle>
          <AlertDescription>
            Your sign-in has not been cleared. Check your connection and try
            again.
          </AlertDescription>
          <Button
            className="col-start-2 mt-3 w-fit"
            disabled={isRefetching}
            onClick={() => void refetch()}
            size="sm"
            variant="outline"
          >
            <RefreshCwIcon data-icon="inline-start" />
            {isRefetching ? 'Trying again…' : 'Try again'}
          </Button>
        </Alert>
      </main>
    )
  }

  if (requireAuth && !user) {
    return <LoadingScreen message="Redirecting to sign in..." />
  }

  if (user && allowedRoles && !allowedRoles.includes(user.role)) {
    return <LoadingScreen message="Redirecting to dashboard..." />
  }

  return children
}
