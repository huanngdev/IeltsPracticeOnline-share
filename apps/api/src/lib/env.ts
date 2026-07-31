import { z } from 'zod'
import { isIP } from 'node:net'

function isIpOrCidr(value: string) {
  const [address, prefix, ...rest] = value.split('/')
  const version = address ? isIP(address) : 0
  if (!version || rest.length > 0) return false
  if (prefix === undefined) return true

  const prefixLength = Number(prefix)
  return (
    Number.isInteger(prefixLength) &&
    prefixLength >= 0 &&
    prefixLength <= (version === 4 ? 32 : 128)
  )
}

const envSchema = z
  .object({
    DATABASE_URL: z.string().url('DATABASE_URL must be a valid database URL'),
    BETTER_AUTH_SECRET: z
      .string()
      .min(32, 'BETTER_AUTH_SECRET must be at least 32 characters'),
    BETTER_AUTH_URL: z.string().url().optional(),
    BETTER_AUTH_TRUSTED_PROXIES: z
      .string()
      .default('')
      .refine(
        (value) =>
          value
            .split(',')
            .map((proxy) => proxy.trim())
            .filter(Boolean)
            .every(isIpOrCidr),
        'BETTER_AUTH_TRUSTED_PROXIES must contain comma-separated IP addresses or CIDR ranges',
      ),
    WEB_URL: z
      .string()
      .min(1)
      .default('http://localhost:3000')
      .refine(
        (value) =>
          value
            .split(',')
            .map((origin) => origin.trim())
            .filter(Boolean)
            .every((origin) => z.url().safeParse(origin).success),
        'WEB_URL must contain comma-separated URLs',
      ),
    GOOGLE_CLIENT_ID: z.string().min(1, 'GOOGLE_CLIENT_ID is required'),
    GOOGLE_CLIENT_SECRET: z.string().min(1, 'GOOGLE_CLIENT_SECRET is required'),
    OPENROUTER_API_KEY: z.string().min(1).optional(),
    OPENROUTER_READING_IMPORT_MODEL: z
      .string()
      .min(1)
      .default('google/gemini-3-flash-preview'),
    OPENROUTER_LISTENING_IMPORT_MODEL: z
      .string()
      .min(1)
      .default('google/gemini-3-flash-preview'),
    OPENROUTER_LISTENING_TRANSCRIPT_FORMAT_MODEL: z
      .string()
      .min(1)
      .default('google/gemini-2.5-flash-lite'),
    OPENROUTER_LISTENING_TRANSCRIPTION_MODEL: z
      .string()
      .min(1)
      .default('nvidia/parakeet-tdt-0.6b-v3'),
    OPENROUTER_APP_NAME: z.string().min(1).default('IELTS Practice Online'),
    OPENROUTER_APP_URL: z.string().url().optional(),
    UPLOADTHING_TOKEN: z.string().min(1, 'UPLOADTHING_TOKEN is required'),
    UPLOADTHING_ALLOWED_HOSTS: z.string().min(1).default('ufs.sh,utfs.io'),
    UPSTASH_REDIS_REST_URL: z.string().url().optional(),
    UPSTASH_REDIS_REST_TOKEN: z.string().min(1).optional(),
    API_CACHE_TTL_SECONDS: z.coerce.number().int().min(5).max(3600).default(60),
    AI_RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(100).default(5),
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),
    NO_COLOR: z.string().optional(),
    PORT: z.coerce.number().int().positive().default(5000),
  })
  .refine(
    (value) =>
      Boolean(value.UPSTASH_REDIS_REST_URL) ===
      Boolean(value.UPSTASH_REDIS_REST_TOKEN),
    {
      message:
        'UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN must be provided together',
      path: ['UPSTASH_REDIS_REST_URL'],
    },
  )

function formatEnvError(error: z.ZodError) {
  return error.issues
    .map((issue) => `- ${issue.path.join('.')}: ${issue.message}`)
    .join('\n')
}

const parsedEnv = envSchema.safeParse(Bun.env)

if (!parsedEnv.success) {
  throw new Error(
    `Invalid API environment variables:\n${formatEnvError(parsedEnv.error)}`,
  )
}

const data = parsedEnv.data
const webOrigins = data.WEB_URL.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)
const uploadThingAllowedHosts = data.UPLOADTHING_ALLOWED_HOSTS.split(',')
  .map((host) => host.trim().toLowerCase())
  .filter(Boolean)
const betterAuthTrustedProxies = data.BETTER_AUTH_TRUSTED_PROXIES.split(',')
  .map((proxy) => proxy.trim())
  .filter(Boolean)

export const env = {
  databaseUrl: data.DATABASE_URL,
  betterAuthSecret: data.BETTER_AUTH_SECRET,
  betterAuthUrl: data.BETTER_AUTH_URL ?? `http://localhost:${data.PORT}`,
  betterAuthTrustedProxies,
  webUrl: webOrigins[0] ?? 'http://localhost:3000',
  webOrigins,
  googleClientId: data.GOOGLE_CLIENT_ID,
  googleClientSecret: data.GOOGLE_CLIENT_SECRET,
  openRouterApiKey: data.OPENROUTER_API_KEY,
  openRouterReadingImportModel: data.OPENROUTER_READING_IMPORT_MODEL,
  openRouterListeningImportModel: data.OPENROUTER_LISTENING_IMPORT_MODEL,
  openRouterListeningTranscriptFormatModel:
    data.OPENROUTER_LISTENING_TRANSCRIPT_FORMAT_MODEL,
  openRouterListeningTranscriptionModel:
    data.OPENROUTER_LISTENING_TRANSCRIPTION_MODEL,
  openRouterAppName: data.OPENROUTER_APP_NAME,
  openRouterAppUrl: data.OPENROUTER_APP_URL ?? webOrigins[0] ?? data.WEB_URL,
  uploadThingToken: data.UPLOADTHING_TOKEN,
  uploadThingAllowedHosts,
  upstashRedisRestUrl: data.UPSTASH_REDIS_REST_URL,
  upstashRedisRestToken: data.UPSTASH_REDIS_REST_TOKEN,
  apiCacheTtlSeconds: data.API_CACHE_TTL_SECONDS,
  aiRateLimitMax: data.AI_RATE_LIMIT_MAX,
  nodeEnv: data.NODE_ENV,
  noColor: Boolean(data.NO_COLOR),
  port: data.PORT,
}
