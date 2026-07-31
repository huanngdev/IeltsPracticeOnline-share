import { z } from 'zod'

import type { AuthUser } from '@/stores/auth-store'
import { api } from '@/lib/http'
import { paths } from '@/routes/paths'

export const signInSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
})

export const signUpSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters'),
    email: z.string().trim().toLowerCase().email('Enter a valid email address'),
    password: z.string().min(12, 'Password must be at least 12 characters'),
    confirmPassword: z.string().min(1, 'Confirm your password'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

const socialResponseSchema = z.object({
  url: z.string().url().optional(),
})

const authUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  image: z.string().nullable().optional(),
  role: z.enum(['student', 'teacher', 'admin']).catch('student'),
})

const sessionResponseSchema = z
  .object({
    user: authUserSchema,
  })
  .nullable()

export type SignInValues = z.infer<typeof signInSchema>
export type SignUpValues = z.infer<typeof signUpSchema>

export function getSafeRedirectPath(value: string | null) {
  if (!value) return paths.dashboard

  try {
    const url = new URL(value, window.location.origin)
    if (url.origin !== window.location.origin) return paths.dashboard

    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return paths.dashboard
  }
}

export async function signInWithEmail(values: SignInValues) {
  const response = await api.post('/api/auth/sign-in/email', values)
  return response.data
}

export async function signUpWithEmail(values: SignUpValues) {
  const response = await api.post('/api/auth/sign-up/email', {
    name: values.name,
    email: values.email,
    password: values.password,
  })

  return response.data
}

export async function getGoogleSignInUrl() {
  const authPath = window.location.pathname.startsWith(paths.signUp)
    ? paths.signUp
    : paths.signIn
  const errorCallbackURL = new URL(authPath, window.location.origin)
  errorCallbackURL.searchParams.set('error', 'oauth_cancelled')

  const response = await api.post('/api/auth/sign-in/social', {
    provider: 'google',
    callbackURL: `${window.location.origin}${paths.dashboard}`,
    errorCallbackURL: errorCallbackURL.toString(),
  })
  const parsedResponse = socialResponseSchema.parse(response.data)

  if (!parsedResponse.url) {
    throw new Error('Google sign-in URL was not returned')
  }

  return parsedResponse.url
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const response = await api.get('/api/auth/get-session')
  const parsedResponse = sessionResponseSchema.parse(response.data)

  return parsedResponse?.user ?? null
}

export async function signOut() {
  const response = await api.post('/api/auth/sign-out')
  return response.data
}
