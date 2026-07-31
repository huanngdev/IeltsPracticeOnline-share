import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { useNavigate, useSearchParams } from 'react-router-dom'

import {
  getGoogleSignInUrl,
  getSafeRedirectPath,
  signInSchema,
  signInWithEmail,
  signUpSchema,
  signUpWithEmail,
  type SignInValues,
  type SignUpValues,
} from '@/components/auth/auth-actions'
import { loginToastStorageKey } from '@/components/auth/auth-constants'

function useAuthRedirect() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const redirectTo = getSafeRedirectPath(
    searchParams.get('redirectTo'),
  )

  return (url = redirectTo) => {
    window.sessionStorage.setItem(loginToastStorageKey, '1')

    if (url.startsWith('/')) {
      void navigate(url, { replace: true })
      return
    }

    window.location.assign(url)
  }
}

export function useSignInForm() {
  const redirect = useAuthRedirect()
  const [showPassword, setShowPassword] = useState(false)
  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    mode: 'onSubmit',
    reValidateMode: 'onSubmit',
    defaultValues: { email: '', password: '' },
  })
  const signInMutation = useMutation({
    mutationFn: signInWithEmail,
    onSuccess: () => redirect(),
  })
  const googleMutation = useMutation({
    mutationFn: getGoogleSignInUrl,
    onSuccess: redirect,
  })

  return {
    form,
    showPassword,
    togglePassword: () => setShowPassword((value) => !value),
    signInMutation,
    googleMutation,
    rootError: signInMutation.error ?? googleMutation.error,
    isBusy: signInMutation.isPending || googleMutation.isPending,
  }
}

export function useSignUpForm() {
  const redirect = useAuthRedirect()
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const form = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    mode: 'onSubmit',
    reValidateMode: 'onSubmit',
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  })
  const signUpMutation = useMutation({
    mutationFn: signUpWithEmail,
    onSuccess: () => redirect(),
  })
  const googleMutation = useMutation({
    mutationFn: getGoogleSignInUrl,
    onSuccess: redirect,
  })

  return {
    form,
    showPassword,
    showConfirmPassword,
    togglePassword: () => setShowPassword((value) => !value),
    toggleConfirmPassword: () =>
      setShowConfirmPassword((value) => !value),
    signUpMutation,
    googleMutation,
    rootError: signUpMutation.error ?? googleMutation.error,
    isBusy: signUpMutation.isPending || googleMutation.isPending,
  }
}
