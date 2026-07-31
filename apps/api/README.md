# Hono App

API app using shared workspace configs:

- ESLint: `@repo/eslint-config/hono`
- TypeScript: `@repo/typescript-config/hono.json`

## Commands

- `bun run dev`: start the API with hot reload
- `bun run build`: build the API into `dist`
- `bun run lint`: run ESLint
- `bun run check-types`: run TypeScript checks

## AI Import Env

- `OPENROUTER_API_KEY`: required when using Reading PDF AI import
- `OPENROUTER_READING_IMPORT_MODEL`: optional, defaults to `google/gemini-3-flash-preview`
- `OPENROUTER_LISTENING_IMPORT_MODEL`: optional, defaults to `google/gemini-3-flash-preview`
- `OPENROUTER_LISTENING_TRANSCRIPT_FORMAT_MODEL`: optional, defaults to the
  low-latency `google/gemini-2.5-flash-lite` formatter
- `OPENROUTER_LISTENING_TRANSCRIPTION_MODEL`: optional, defaults to
  `nvidia/parakeet-tdt-0.6b-v3`
- `OPENROUTER_APP_NAME`: optional OpenRouter dashboard attribution name
- `OPENROUTER_APP_URL`: optional OpenRouter dashboard attribution URL

PDF imports are sent to OpenRouter by URL and parsed with its Cloudflare AI
file parser. The API does not download or parse PDFs in JavaScript.
Generative requests ask OpenRouter to prioritize the highest-throughput
provider available for the selected model.

## Production storage and security

- Set both `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` to enable
  cached practice reads, Better Auth secondary storage, and distributed AI rate
  limits.
- Set `WEB_URL` to the exact comma-separated frontend origins allowed by CORS
  and Better Auth. Do not include unused development origins in production.
- Keep `UPLOADTHING_ALLOWED_HOSTS` restricted to the hosts used by your
  UploadThing account; remote PDF URLs outside this allowlist are rejected.
- Use HTTPS for `BETTER_AUTH_URL` and every production `WEB_URL` so secure auth
  cookies are enabled.
- Email verification and password reset require a transactional email provider
  before they can be enabled safely.
