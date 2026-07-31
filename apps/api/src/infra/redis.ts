import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'

import { env } from '../lib/env'
import { logger } from '../lib/logger'

const redis =
  env.upstashRedisRestUrl && env.upstashRedisRestToken
    ? new Redis({
        url: env.upstashRedisRestUrl,
        token: env.upstashRedisRestToken,
        signal: () => AbortSignal.timeout(1_500),
      })
    : null

const aiRateLimit = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(env.aiRateLimitMax, '10 m'),
      prefix: 'ielts:rate-limit:ai',
      analytics: true,
      timeout: 1_500,
    })
  : null

const incrementWithFixedTtlScript = `
local count = redis.call('INCR', KEYS[1])
if count == 1 then
  redis.call('EXPIRE', KEYS[1], ARGV[1])
end
return count
`

function authStorageKey(key: string) {
  return `auth:${key}`
}

function warnAuthStorageFailure(operation: string, error: unknown) {
  logger.warn('Better Auth Redis operation failed; using fallback', {
    operation,
    error: error instanceof Error ? error.message : String(error),
  })
}

async function runAuthStorageOperation<T>(
  operation: string,
  fallback: () => T,
  callback: () => Promise<T>,
) {
  try {
    return await callback()
  } catch (error) {
    warnAuthStorageFailure(operation, error)
    return fallback()
  }
}

const localAuthRateLimits = new Map<
  string,
  { count: number; expiresAt: number }
>()

function incrementLocalAuthRateLimit(key: string, ttl: number) {
  const now = Date.now()
  const current = localAuthRateLimits.get(key)

  if (!current || current.expiresAt <= now) {
    localAuthRateLimits.set(key, { count: 1, expiresAt: now + ttl * 1_000 })
    return 1
  }

  current.count += 1
  return current.count
}

export const authSecondaryStorage = redis
  ? {
      get: async (key: string) =>
        runAuthStorageOperation('get', () => null, () =>
          redis.get<string>(authStorageKey(key)),
        ),
      getAndDelete: async (key: string) =>
        runAuthStorageOperation('getAndDelete', () => null, () =>
          redis.getdel<string>(authStorageKey(key)),
        ),
      increment: async (key: string, ttl: number) =>
        runAuthStorageOperation(
          'increment',
          () => incrementLocalAuthRateLimit(key, ttl),
          () =>
            redis.eval<number[], number>(
              incrementWithFixedTtlScript,
              [authStorageKey(key)],
              [ttl],
            ),
        ),
      set: async (key: string, value: string, ttl?: number) => {
        await runAuthStorageOperation('set', () => undefined, async () => {
          if (ttl) {
            await redis.set(authStorageKey(key), value, { ex: ttl })
            return
          }

          await redis.set(authStorageKey(key), value)
        })
      },
      delete: async (key: string) => {
        await runAuthStorageOperation('delete', () => undefined, async () => {
          await redis.del(authStorageKey(key))
        })
      },
    }
  : undefined

export async function getCachedValue<T>(key: string) {
  if (!redis) return null

  try {
    return await redis.get<T>(key)
  } catch (error) {
    logger.warn('Redis cache read failed', {
      key,
      error: error instanceof Error ? error.message : String(error),
    })
    return null
  }
}

export async function setCachedValue<T>(key: string, value: T, ttl: number) {
  if (!redis) return

  try {
    await redis.set(key, value, { ex: ttl })
  } catch (error) {
    logger.warn('Redis cache write failed', {
      key,
      error: error instanceof Error ? error.message : String(error),
    })
  }
}

export async function deleteCachedValues(keys: string[]) {
  if (!redis || keys.length === 0) return

  try {
    await redis.del(...keys)
  } catch (error) {
    logger.warn('Redis cache invalidation failed', {
      keys,
      error: error instanceof Error ? error.message : String(error),
    })
  }
}

export async function limitAiGeneration(userId: string, operation = 'general') {
  if (!aiRateLimit) {
    return { success: true, reset: 0 }
  }

  try {
    const result = await aiRateLimit.limit(`${operation}:${userId}`)
    return { success: result.success, reset: result.reset }
  } catch (error) {
    logger.warn('AI rate limit check failed', {
      error: error instanceof Error ? error.message : String(error),
    })
    return { success: true, reset: 0 }
  }
}
