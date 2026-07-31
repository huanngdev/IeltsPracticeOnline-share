import { CircleAlertIcon } from 'lucide-react'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'

const authErrorMessages: Record<string, string> = {
  oauth_cancelled: 'Google sign-in was cancelled. You can try again anytime.',
  access_denied: 'Google did not approve the sign-in request.',
  auth_required: 'Please sign in before opening your dashboard.',
}

type AuthErrorAlertProps = {
  error?: string | null
}

export function AuthErrorAlert({ error }: AuthErrorAlertProps) {
  if (!error) return null

  return (
    <Alert variant="destructive">
      <CircleAlertIcon />
      <AlertTitle>Sign-in was not completed</AlertTitle>
      <AlertDescription>
        {authErrorMessages[error] ??
          'The authentication provider returned an error. Please try again.'}
      </AlertDescription>
    </Alert>
  )
}
