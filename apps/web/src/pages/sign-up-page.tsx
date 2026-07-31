import { AuthErrorAlert } from '@/components/auth/auth-error-alert'
import { AuthShell } from '@/components/auth/auth-shell'
import { SignUpForm } from '@/components/auth/sign-up-form'
import { DocumentTitle } from '@/lib/document-title'

export function SignUpPage() {
  const [searchParams] = useSearchParams()
  const authError = searchParams.get('error')

  return (
    <>
      <DocumentTitle title="Create account" />
      <AuthShell
        title="Start practicing today"
        description="Create your account with email or Google."
      >
        <AuthErrorAlert error={authError} />
        <SignUpForm />
      </AuthShell>
    </>
  )
}
import { useSearchParams } from 'react-router-dom'
