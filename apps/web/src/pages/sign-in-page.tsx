import { AuthErrorAlert } from '@/components/auth/auth-error-alert'
import { AuthShell } from '@/components/auth/auth-shell'
import { SignInForm } from '@/components/auth/sign-in-form'
import { DocumentTitle } from '@/lib/document-title'

export function SignInPage() {
  const [searchParams] = useSearchParams()
  const authError = searchParams.get('error')

  return (
    <>
      <DocumentTitle title="Sign in" />
      <AuthShell
        title="Welcome back"
        description="Sign in to continue your IELTS practice."
      >
        <AuthErrorAlert error={authError} />
        <SignInForm />
      </AuthShell>
    </>
  )
}
import { useSearchParams } from 'react-router-dom'
