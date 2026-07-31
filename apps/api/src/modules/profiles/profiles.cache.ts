import {
  deleteCachedValues,
  getCachedValue,
  setCachedValue,
} from '../../infra/redis'
import { env } from '../../lib/env'

const prefix = 'ielts:profiles:v1'
const versions = new Map<string, number>()
const inFlight = new Map<string, Promise<unknown>>()

export const profileCacheKey = (userId: string) => `${prefix}:${userId}`

export async function readThroughProfileCache<T>(
  userId: string,
  load: () => Promise<T>,
) {
  const key = profileCacheKey(userId)
  const cached = await getCachedValue<T>(key)
  if (cached !== null) return cached

  const pending = inFlight.get(key) as Promise<T> | undefined
  if (pending) return pending

  const version = versions.get(key) ?? 0
  const next = load().then(async (value) => {
    if ((versions.get(key) ?? 0) === version) {
      await setCachedValue(key, value, env.apiCacheTtlSeconds)
    }
    return value
  })
  inFlight.set(key, next)
  try {
    return await next
  } finally {
    inFlight.delete(key)
  }
}

export function invalidateProfileCache(userIds: string[]) {
  const keys = [...new Set(userIds)].map(profileCacheKey)
  for (const key of keys) versions.set(key, (versions.get(key) ?? 0) + 1)
  return deleteCachedValues(keys)
}
