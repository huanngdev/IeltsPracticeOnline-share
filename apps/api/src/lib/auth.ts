import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'

import { createDb } from '@repo/db'

import { authSecondaryStorage } from '../infra/redis'

import { env } from './env'

const db = createDb(env.databaseUrl)

export const auth = betterAuth({
  baseURL: env.betterAuthUrl,
  secret: env.betterAuthSecret,
  trustedOrigins: env.webOrigins,
  ...(authSecondaryStorage
    ? { secondaryStorage: authSecondaryStorage }
    : undefined),
  database: drizzleAdapter(db, {
    provider: 'pg',
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 12,
    maxPasswordLength: 128,
  },
  session: {
    storeSessionInDatabase: true,
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60,
      strategy: 'compact',
    },
  },
  verification: {
    storeInDatabase: true,
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    ...(authSecondaryStorage ? { storage: 'secondary-storage' as const } : {}),
  },
  advanced: {
    useSecureCookies: env.nodeEnv === 'production',
    ipAddress: env.betterAuthTrustedProxies.length
      ? { trustedProxies: env.betterAuthTrustedProxies }
      : { ipAddressHeaders: ['x-runtime-client-ip'] },
  },
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ['google'],
    },
  },
  socialProviders: {
    google: {
      clientId: env.googleClientId,
      clientSecret: env.googleClientSecret,
    },
  },
  user: {
    additionalFields: {
      role: {
        type: 'string',
        required: true,
        defaultValue: 'student',
        input: false,
      },
    },
  },
})
