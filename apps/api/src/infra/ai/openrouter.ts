import { createOpenRouter } from '@openrouter/ai-sdk-provider'

import { env } from '../../lib/env'

export function getOpenRouter() {
  if (!env.openRouterApiKey) {
    throw new Error('OPENROUTER_API_KEY is required for AI practice import')
  }

  return createOpenRouter({
    apiKey: env.openRouterApiKey,
    appName: env.openRouterAppName,
    appUrl: env.openRouterAppUrl,
    compatibility: 'strict',
  })
}
