import { Link } from 'react-router-dom'
import {
  EyeIcon,
  EyeOffIcon,
  Loader2Icon,
  LockIcon,
  MailIcon,
} from 'lucide-react'
import { GoogleIcon } from '@/components/brand/google-icon'
import { Button } from '@/components/ui/button'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from '@/components/ui/field'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'
import { getApiErrorMessage } from '@/lib/api-error'
import { useSignInForm } from '@/hooks/use-auth-forms'

export function SignInForm() {
  const {
    form,
    showPassword,
    togglePassword,
    signInMutation,
    googleMutation,
    rootError,
    isBusy,
  } = useSignInForm()

  return (
    <form
      noValidate
      aria-busy={isBusy}
      className="flex flex-col gap-6"
      onSubmit={form.handleSubmit((values) => signInMutation.mutate(values))}
    >
      <FieldGroup>
        <Field data-invalid={Boolean(form.formState.errors.email)}>
          <FieldLabel htmlFor="sign-in-email">Email</FieldLabel>
          <InputGroup>
            <InputGroupAddon>
              <MailIcon />
            </InputGroupAddon>
            <InputGroupInput
              id="sign-in-email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="you@example.com"
              disabled={isBusy}
              aria-invalid={Boolean(form.formState.errors.email)}
              {...form.register('email')}
            />
          </InputGroup>
          <FieldError errors={[form.formState.errors.email]} />
        </Field>
        <Field data-invalid={Boolean(form.formState.errors.password)}>
          <FieldLabel htmlFor="sign-in-password">Password</FieldLabel>
          <InputGroup>
            <InputGroupAddon>
              <LockIcon />
            </InputGroupAddon>
            <InputGroupInput
              id="sign-in-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              disabled={isBusy}
              aria-invalid={Boolean(form.formState.errors.password)}
              {...form.register('password')}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                disabled={isBusy}
                onClick={togglePassword}
                size="icon-xs"
                type="button"
              >
                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
          <FieldError errors={[form.formState.errors.password]} />
        </Field>
        {rootError ? (
          <FieldError>{getApiErrorMessage(rootError)}</FieldError>
        ) : null}
        <Button type="submit" disabled={isBusy}>
          {signInMutation.isPending ? (
            <Loader2Icon data-icon="inline-start" />
          ) : null}
          {signInMutation.isPending ? 'Signing in...' : 'Sign in'}
        </Button>
        <FieldSeparator>or</FieldSeparator>
        <Button
          type="button"
          variant="outline"
          disabled={isBusy}
          onClick={() => googleMutation.mutate()}
        >
          {googleMutation.isPending ? (
            <Loader2Icon data-icon="inline-start" />
          ) : (
            <GoogleIcon data-icon="inline-start" />
          )}
          {googleMutation.isPending
            ? 'Opening Google...'
            : 'Continue with Google'}
        </Button>
        <FieldDescription className="text-center">
          New to IELTS Practice? <Link to={paths.signUp}>Create account</Link>
        </FieldDescription>
      </FieldGroup>
    </form>
  )
}
import { paths } from '@/routes/paths'
