import { z } from 'zod'

const envSchema = z.object({
  VITE_API_URL: z.string().url('VITE_API_URL must be a valid URL'),
})

function formatEnvError(error: z.ZodError) {
  return error.issues
    .map((issue) => `- ${issue.path.join('.')}: ${issue.message}`)
    .join('\n')
}

const parsedEnv = envSchema.safeParse(import.meta.env)

if (!parsedEnv.success) {
  throw new Error(
    `Invalid web environment variables:\n${formatEnvError(parsedEnv.error)}`,
  )
}

export const env = {
  apiUrl: parsedEnv.data.VITE_API_URL,
}
