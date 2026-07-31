# IELTS Practice Online Agent Guide

These instructions apply to the entire repository.

## Use the repository skills

Before changing code, select the smallest relevant set of skills from
`.agents/skills` and read each selected `SKILL.md` completely. Follow referenced
rules only when they apply to the task.

- Always use `karpathy-guidelines` when writing, reviewing, or refactoring code.
- Use `shadcn` for work under `apps/web` that creates, changes, or composes UI.
- Use `frontend-design` or `ui-ux-pro-max` for visual redesign, responsive UX,
  accessibility, interaction, typography, color, or layout work.
- Use `better-auth-best-practices` for Better Auth configuration, sessions,
  adapters, providers, environment variables, and general auth architecture.
- Use `create-auth-skill` when adding authentication to a new or existing app.
- Use `email-and-password-best-practices` for credentials, email verification,
  password policy, password reset, or password hashing.
- Use `organization-best-practices` for organizations, tenants, teams, roles,
  permissions, invitations, or RBAC.
- Use `two-factor-authentication-best-practices` for MFA, TOTP, OTP, backup
  codes, or trusted-device flows.

If more than one skill applies, state the order in which they will be used.
Do not use a skill merely because it exists; use it when its scope matches the
requested work.

## Architecture boundaries

### React UI and hooks

- Page and feature components should primarily render UI. Put data loading,
  mutations, form orchestration, debouncing, navigation synchronization, and
  other business behavior in focused reusable hooks under `apps/web/src/hooks`.
- Keep intrinsic, tightly coupled visual behavior in the component when
  extracting it would make the code harder to understand.
- Do not pass three or more feature-state or feature-action props through child
  components. Move genuinely shared client state to a focused Zustand store,
  or expose a cohesive hook/controller at the component that consumes it.
- Do not put server data in Zustand. TanStack Query is the frontend server-state
  store and must own fetched lists, details, request deduplication, staleness,
  retries, mutation updates, and invalidation.
- Define stable query-key factories. After mutations, update or invalidate every
  affected list/detail query so navigation never shows stale data.
- Avoid mount-time `useEffect` fetching. Use TanStack Query hooks instead.

### API, database, and caching

- Validate all request params, query strings, and bodies with Zod at the API
  boundary. Never trust client-side validation.
- Enforce authentication and authorization on every protected server endpoint.
  Frontend route guards are user experience only, not a security boundary.
- Keep role checks centralized and deny access with `401` for no session and
  `403` for insufficient permissions.
- Use Upstash Redis for shared production caching, Better Auth secondary
  storage, and distributed rate limits. The application must remain functional
  without Redis during local development.
- Use read-through caching for expensive practice reads, finite TTLs, cache-key
  versioning, stampede protection, and explicit invalidation after every write.
- Database writes and cache invalidation belong in services, not route handlers.
- Add a migration for every schema change. Never edit an already-applied
  migration to represent a new schema change.

### Security

- Keep secrets server-only and document every required value in the appropriate
  `.env.example`. Never commit real credentials or expose them through `VITE_*`.
- Use exact production origin allowlists for CORS and Better Auth trusted
  origins. Do not silently permit development origins in production code.
- Keep CSRF and origin checks enabled. Use secure, HTTP-only auth cookies in
  production and never store session tokens in local storage.
- Validate redirects as same-origin paths before navigation.
- Allowlist hosts before the server or an AI provider consumes a user-supplied
  remote URL. Validate upload type and size on the server.
- Rate-limit authentication and expensive AI endpoints. Apply bounded network
  timeouts and avoid leaking internal errors to clients.
- Do not enable email verification, password reset, SMS, or OTP flows without a
  real delivery provider and complete end-to-end handling.

## Code quality

- Make the smallest coherent change that solves the requested problem. Reuse
  existing utilities and components before adding abstractions.
- Prefer clear domain names and small modules. Remove imports and code made
  obsolete by the current change, but preserve unrelated user work.
- Use the configured `@/` aliases in the web app and repository package exports
  across workspaces.
- For shadcn components, follow `.agents/skills/shadcn/SKILL.md`: use existing
  primitives, semantic tokens, accessible titles/labels, and documented Base UI
  composition.
- Do not weaken TypeScript, ESLint, Zod schemas, auth checks, or security headers
  to make a change pass.

## Required verification

Run these from the repository root before handing off code:

```sh
bun run check-types
bun run lint
bun run build
git diff --check
```

Add or run focused tests when the affected area has a test harness. If a check
cannot run because an external service or environment variable is unavailable,
report that explicitly and still run every independent check.
