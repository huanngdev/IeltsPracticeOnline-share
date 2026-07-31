import { Link } from 'react-router-dom'
import {
  EyeIcon,
  EyeOffIcon,
  Loader2Icon,
  LockIcon,
  MailIcon,
  UserIcon,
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
import { useSignUpForm } from '@/hooks/use-auth-forms'

export function SignUpForm() {
  const {
    form,
    showPassword,
    showConfirmPassword,
    togglePassword,
    toggleConfirmPassword,
    signUpMutation,
    googleMutation,
    rootError,
    isBusy,
  } = useSignUpForm()

  return (
    <form
      noValidate
      aria-busy={isBusy}
      className="flex flex-col gap-6"
      onSubmit={form.handleSubmit((values) => signUpMutation.mutate(values))}
    >
      <FieldGroup>
        <Field data-invalid={Boolean(form.formState.errors.name)}>
          <FieldLabel htmlFor="sign-up-name">Name</FieldLabel>
          <InputGroup>
            <InputGroupAddon>
              <UserIcon />
            </InputGroupAddon>
            <InputGroupInput
              id="sign-up-name"
              autoComplete="name"
              placeholder="Nguyen Van An"
              disabled={isBusy}
              aria-invalid={Boolean(form.formState.errors.name)}
              {...form.register('name')}
            />
          </InputGroup>
          <FieldError errors={[form.formState.errors.name]} />
        </Field>
        <Field data-invalid={Boolean(form.formState.errors.email)}>
          <FieldLabel htmlFor="sign-up-email">Email</FieldLabel>
          <InputGroup>
            <InputGroupAddon>
              <MailIcon />
            </InputGroupAddon>
            <InputGroupInput
              id="sign-up-email"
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
          <FieldLabel htmlFor="sign-up-password">Password</FieldLabel>
          <InputGroup>
            <InputGroupAddon>
              <LockIcon />
            </InputGroupAddon>
            <InputGroupInput
              id="sign-up-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="At least 12 characters"
              minLength={12}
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
          <FieldDescription>Use 12 or more characters.</FieldDescription>
          <FieldError errors={[form.formState.errors.password]} />
        </Field>
        <Field data-invalid={Boolean(form.formState.errors.confirmPassword)}>
          <FieldLabel htmlFor="sign-up-confirm-password">
            Confirm password
          </FieldLabel>
          <InputGroup>
            <InputGroupAddon>
              <LockIcon />
            </InputGroupAddon>
            <InputGroupInput
              id="sign-up-confirm-password"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Re-enter your password"
              minLength={12}
              disabled={isBusy}
              aria-invalid={Boolean(form.formState.errors.confirmPassword)}
              {...form.register('confirmPassword')}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                aria-label={
                  showConfirmPassword ? 'Hide password' : 'Show password'
                }
                disabled={isBusy}
                onClick={toggleConfirmPassword}
                size="icon-xs"
                type="button"
              >
                {showConfirmPassword ? <EyeOffIcon /> : <EyeIcon />}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
          <FieldError errors={[form.formState.errors.confirmPassword]} />
        </Field>
        {rootError ? (
          <FieldError>{getApiErrorMessage(rootError)}</FieldError>
        ) : null}
        <Button type="submit" disabled={isBusy}>
          {signUpMutation.isPending ? (
            <Loader2Icon data-icon="inline-start" />
          ) : null}
          {signUpMutation.isPending ? 'Creating account...' : 'Create account'}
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
          Already have an account? <Link to={paths.signIn}>Sign in</Link>
        </FieldDescription>
      </FieldGroup>
    </form>
  )
}
import { paths } from '@/routes/paths'
