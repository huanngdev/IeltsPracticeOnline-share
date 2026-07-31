import { config } from '@repo/vite-config/react'
import { defineConfig, loadEnv } from 'vite'
import { z } from 'zod'

const envSchema = z.object({
  VITE_API_URL: z.string().url('VITE_API_URL must be a valid URL'),
})

function formatEnvError(error: z.ZodError) {
  return error.issues
    .map((issue) => `- ${issue.path.join('.')}: ${issue.message}`)
    .join('\n')
}

export default defineConfig(({ mode }) => {
  const parsedEnv = envSchema.safeParse(loadEnv(mode, process.cwd(), ''))

  if (!parsedEnv.success) {
    throw new Error(
      `Invalid web environment variables:\n${formatEnvError(parsedEnv.error)}`,
    )
  }

  return config
})
