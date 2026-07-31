import {
  deleteCachedValues,
  getCachedValue,
  setCachedValue,
} from '../../infra/redis'
import { env } from '../../lib/env'

const cachePrefix = 'ielts:practices:v3'
const analyticsRanges = ['all', '7d', '30d', '90d'] as const
const inFlightLoads = new Map<string, Promise<unknown>>()
const cacheVersions = new Map<string, number>()

export const practiceCacheKeys = {
  list: `${cachePrefix}:list`,
  detail: (practiceId: string) => `${cachePrefix}:${practiceId}:detail`,
  pdfSource: (practiceId: string) =>
    `${cachePrefix}:${practiceId}:reading:pdf-source`,
  questions: (practiceId: string) =>
    `${cachePrefix}:${practiceId}:reading:questions`,
  listeningContent: (practiceId: string) =>
    `${cachePrefix}:${practiceId}:listening:content`,
  analytics: (practiceId: string, range: (typeof analyticsRanges)[number]) =>
    `${cachePrefix}:${practiceId}:analytics:${range}`,
}

export async function readThroughPracticeCache<T>(
  key: string,
  load: () => Promise<T>,
) {
  const cached = await getCachedValue<T>(key)
  if (cached !== null) return cached

  const pendingLoad = inFlightLoads.get(key) as Promise<T> | undefined
  if (pendingLoad) return pendingLoad

  const version = cacheVersions.get(key) ?? 0
  const nextLoad = load().then(async (value) => {
    if ((cacheVersions.get(key) ?? 0) === version) {
      await setCachedValue(key, value, env.apiCacheTtlSeconds)
    }
    return value
  })
  inFlightLoads.set(key, nextLoad)

  try {
    return await nextLoad
  } finally {
    inFlightLoads.delete(key)
  }
}

export function invalidatePracticeCache(practiceId?: string) {
  const keys = [
    practiceCacheKeys.list,
    ...(practiceId
      ? [
          practiceCacheKeys.detail(practiceId),
          practiceCacheKeys.pdfSource(practiceId),
          practiceCacheKeys.questions(practiceId),
          practiceCacheKeys.listeningContent(practiceId),
          ...analyticsRanges.map((range) =>
            practiceCacheKeys.analytics(practiceId, range),
          ),
        ]
      : []),
  ]

  for (const key of keys) {
    cacheVersions.set(key, (cacheVersions.get(key) ?? 0) + 1)
  }

  return deleteCachedValues(keys)
}

export function invalidatePracticeAnalyticsCache(practiceId: string) {
  const keys = analyticsRanges.map((range) =>
    practiceCacheKeys.analytics(practiceId, range),
  )

  for (const key of keys) {
    cacheVersions.set(key, (cacheVersions.get(key) ?? 0) + 1)
  }

  return deleteCachedValues(keys)
}
